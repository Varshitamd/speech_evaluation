import os
import sys
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..core.config import settings

from ..database.connection import get_db
from ..database.models import Phrase, Submission
from ..schemas import PhraseOut
from ..shared.utils.file_handler import save_audio_file
from ..shared.utils.text_helpers import japanese_to_romaji

try:
    from ..features.evaluation import whisper_engine as stt
    from ..features.evaluation import word_match
    from ..features.evaluation import scoring_engine as pronunciation
    from ..shared.utils import text_helpers as romaji
    AI_AVAILABLE = True
except ImportError as e:
    AI_AVAILABLE = False
    print(f"WARNING: AI modules not found ({e}). Submission will continue without automatic scoring.")

try:
    from ..features.audio.upload_service import upload_audio_to_s3
except ImportError:
    print("WARNING: upload_service not found. Uploads will be local only.")
    def upload_audio_to_s3(*args, **kwargs): return None

router = APIRouter(prefix="/api", tags=["student"])


# ── POST /api/romanize ────────────────────────────────────────────────────────

class RomanizeRequest(BaseModel):
    text: str

@router.post("/romanize")
def romanize_text(body: RomanizeRequest):
    """Convert Japanese text (kana + kanji) to Hepburn Romaji."""
    result = japanese_to_romaji(body.text.strip())
    return {"romaji": result.upper()}


# ── GET /api/phrase ───────────────────────────────────────────────────────────

@router.get("/phrase", response_model=PhraseOut)
def get_phrase(db: Session = Depends(get_db)):
    """Return the first phrase (or a random one if you prefer)."""
    phrase = db.query(Phrase).first()
    if not phrase:
        raise HTTPException(status_code=404, detail="No phrases available")
    return phrase


# ── POST /api/submit ──────────────────────────────────────────────────────────

@router.post("/submit")
async def submit_recording(
    student_name: str = Form(...),
    student_email: str = Form(None),  # Made optional
    student_id: str = Form(None),  # Added as alias
    student_phone: str = Form(""),
    phrase_id: int = Form(...),
    audio: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    Accept student audio submission.
    Saves the audio file, performs automatic AI evaluation, 
    and stores the results in the database.
    """
    # Use either email or ID as the primary identifier
    email_to_save = student_email or student_id or "Anonymous"
    # 1. Verify phrase exists
    phrase = db.query(Phrase).filter(Phrase.id == phrase_id).first()
    if not phrase:
        raise HTTPException(status_code=404, detail="Phrase not found")

    # 2. Save file locally first (needed for AI processing if done on backend server)
    local_audio_url = await save_audio_file(audio)
    
    # Get absolute path for AI processing
    filename = os.path.basename(local_audio_url)
    audio_path = os.path.join(settings.UPLOADS_DIR, "speech", filename)

    # 2.5 Upload to S3
    s3_object_name = f"student_{filename}"
    s3_url = upload_audio_to_s3(audio_path, object_name=s3_object_name)
    
    # Use S3 URL for the database if upload was successful
    # Otherwise fallback to local URL (though user prefers S3)
    final_audio_url = s3_url if s3_url else local_audio_url

    # 3. AI Evaluation
    ai_results = {
        "transcription": None,
        "romaji_stu": None,
        "word_accuracy": None,
        "fluency_score": None,
        "pronunciation_score": None,
        "final_score": None,
        "confidence": None,
    }

    if AI_AVAILABLE:
        try:
            # transcription
            stu_jp, confidence = stt.transcribe_audio(audio_path)
            stu_romaji = romaji.japanese_to_romaji(stu_jp)
            
            ref_romaji = phrase.romaji or romaji.japanese_to_romaji(phrase.japanese_text)
            
            # scoring
            word_acc, matched, total, details = word_match.analyze_words(ref_romaji, stu_romaji)
            pronun_s = pronunciation.pronunciation_score(confidence)
            fluency_s = pronunciation.fluency_score(confidence, len(ref_romaji.split()), len(stu_romaji.split()))
            
            # final aggregate (example weighting)
            final_s = round(0.5 * word_acc + 0.3 * fluency_s + 0.2 * pronun_s, 1)

            ai_results.update({
                "transcription": stu_jp,
                "romaji_stu": stu_romaji,
                "word_accuracy": int(word_acc),
                "fluency_score": int(fluency_s),
                "pronunciation_score": int(pronun_s),
                "final_score": int(final_s),
                "confidence": int(confidence * 100),
            })
        except Exception as e:
            print(f"Error during AI evaluation: {e}")

    # 4. Persist submission
    # Scale final_score (0-100) to teacher score (0-10)
    suggested_score = None
    if ai_results["final_score"] is not None:
        suggested_score = round(ai_results["final_score"] / 10)

    submission = Submission(
        student_name=student_name,
        student_email=email_to_save,
        student_phone=student_phone or None,
        phrase_id=phrase_id,
        audio_url=final_audio_url,
        # AI fields
        transcription=ai_results["transcription"],
        romaji_stu=ai_results["romaji_stu"],
        word_accuracy=ai_results["word_accuracy"],
        fluency_score=ai_results["fluency_score"],
        pronunciation_score=ai_results["pronunciation_score"],
        final_score=ai_results["final_score"],
        confidence=ai_results["confidence"],
        # Pre-fill teacher evaluation with AI suggestion
        score=suggested_score,
        feedback=f"AI Suggested Score: {suggested_score}/10 based on analysis." if suggested_score is not None else None
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)

    # 5. Cleanup local storage (as requested: delete existing storage)
    if os.path.exists(audio_path):
        try:
            os.remove(audio_path)
            print(f"Cleaned up local file: {audio_path}")
        except Exception as e:
            print(f"Failed to cleanup local file: {e}")

    return {
        "success": True,
        "submission_id": submission.id,
        "message": "Recording submitted and evaluated successfully!",
        "scores": {
            "word_accuracy": ai_results["word_accuracy"],
            "fluency_score": ai_results["fluency_score"],
            "pronunciation_score": ai_results["pronunciation_score"],
            "final_score": ai_results["final_score"],
        } if AI_AVAILABLE else None
    }
