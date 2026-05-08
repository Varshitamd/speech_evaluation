import os
import sys
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..core.config import settings

from ..database.connection import get_db, SessionLocal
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


# ── BACKGROUND TASK ───────────────────────────────────────────────────────────

def background_process_submission(submission_id: int, audio_path: str, ref_romaji: str):
    """
    Background worker to upload audio to S3, run Whisper STT and AI evaluation,
    and then update the database record. It cleans up the local file at the end.
    """
    db = SessionLocal()
    try:
        submission = db.query(Submission).filter(Submission.id == submission_id).first()
        if not submission:
            return

        filename = os.path.basename(audio_path)
        
        # 1. Upload to S3
        s3_object_name = f"student_{filename}"
        s3_url = upload_audio_to_s3(audio_path, object_name=s3_object_name)
        if s3_url:
            submission.audio_url = s3_url
            db.commit()

        # 2. AI Evaluation
        if AI_AVAILABLE:
            try:
                # transcription
                stu_jp, confidence = stt.transcribe_audio(audio_path)
                stu_romaji = romaji.japanese_to_romaji(stu_jp)
                
                # scoring
                word_acc, matched, total, details = word_match.analyze_words(ref_romaji, stu_romaji)
                pronun_s = pronunciation.pronunciation_score(confidence)
                fluency_s = pronunciation.fluency_score(confidence, len(ref_romaji.split()), len(stu_romaji.split()))
                
                # final aggregate
                final_s = round(0.5 * word_acc + 0.3 * fluency_s + 0.2 * pronun_s, 1)

                # Explicit failure conditions (silence or complete mismatch)
                if not stu_jp.strip() or word_acc == 0:
                    fluency_s = 0
                    pronun_s = 0
                    final_s = 0
                    confidence = 0.0  # Optional: zeroes out system trust if nothing valid was heard

                submission.transcription = stu_jp
                submission.romaji_stu = stu_romaji
                submission.word_accuracy = int(word_acc)
                submission.fluency_score = int(fluency_s)
                submission.pronunciation_score = int(pronun_s)
                submission.final_score = int(final_s)
                submission.confidence = int(confidence * 100)

                # Pre-fill teacher evaluation with AI suggestion
                suggested_score = round(final_s / 10)
                submission.score = suggested_score
                submission.feedback = "AI Suggested Score: 0/10 (No speech detected or complete mismatch)." if final_s == 0 else f"AI Suggested Score: {suggested_score}/10 based on analysis."
                
                db.commit()
            except Exception as e:
                print(f"Error during AI evaluation: {e}")

    except Exception as e:
        print(f"Background task failed: {e}")

    finally:
        db.close()
        # 3. Cleanup local storage
        if os.path.exists(audio_path):
            try:
                os.remove(audio_path)
                print(f"Cleaned up local file: {audio_path}")
            except Exception as e:
                print(f"Failed to cleanup local file: {e}")


# ── POST /api/submit ──────────────────────────────────────────────────────────

@router.post("/submit")
async def submit_recording(
    background_tasks: BackgroundTasks,
    student_name: str = Form(...),
    student_email: str = Form(None),
    student_id: str = Form(None),
    student_phone: str = Form(""),
    phrase_id: int = Form(...),
    audio: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    Accept student audio submission.
    Saves the audio file locally and creates an immediate database record.
    Offloads AI evaluation and S3 uploading to a background task so the
    user doesn't have to wait 20+ seconds.
    """
    import re
    # Validate name
    clean_name = student_name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Student name is required.")
    if len(clean_name) > 100:
        raise HTTPException(status_code=400, detail="Full name must not exceed 100 characters.")
    if re.search(r'\s{2,}', clean_name):
        raise HTTPException(status_code=400, detail="Full name must not contain consecutive spaces.")
    if not re.match(r'^[a-zA-Z\s]+$', clean_name):
        raise HTTPException(status_code=400, detail="Full name must only contain alphabetical characters.")

    # Validate email
    clean_email = (student_email or "").strip()
    if clean_email:
        if not re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$', clean_email):
            raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    # Use either email or ID as the primary identifier
    email_to_save = clean_email or student_id or "Anonymous"
    
    # 1. Verify phrase exists
    phrase = db.query(Phrase).filter(Phrase.id == phrase_id).first()
    if not phrase:
        raise HTTPException(status_code=404, detail="Phrase not found")
        
    # Check for duplicate submission
    if email_to_save != "Anonymous":
        existing_submission = db.query(Submission).filter(
            Submission.student_email == email_to_save,
            Submission.phrase_id == phrase_id
        ).first()
        if existing_submission:
            raise HTTPException(
                status_code=400, 
                detail="You have already submitted a recording for this test."
            )

    ref_romaji = phrase.romaji or (japanese_to_romaji(phrase.japanese_text) if AI_AVAILABLE else "")

    # 2. Save file locally (needed for AI processing on backend)
    local_audio_url = await save_audio_file(audio)
    
    # Get absolute path for Background Task processing
    filename = os.path.basename(local_audio_url)
    audio_path = os.path.join(settings.UPLOADS_DIR, "speech", filename)

    # 3. Create initial submission record
    submission = Submission(
        student_name=student_name,
        student_email=email_to_save,
        student_phone=student_phone or None,
        phrase_id=phrase_id,
        audio_url=local_audio_url,  # Temp URL, will be replaced by background task if S3 used
        # Leave AI fields empty for now
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)

    # 4. Enqueue background task processing for AI and S3
    background_tasks.add_task(
        background_process_submission, 
        submission_id=submission.id, 
        audio_path=audio_path, 
        ref_romaji=ref_romaji
    )

    return {
        "success": True,
        "submission_id": submission.id,
        "message": "Recording submitted successfully! Evaluation is running in the background.",
        "scores": None
    }
