"""
routes/student.py – Public student-facing routes.
  GET  /api/phrase        → returns one (random) phrase
  POST /api/submit        → accepts multipart form + audio, saves submission
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Phrase, Submission
from ..schemas import PhraseOut
from ..utils.file_handler import save_audio_file

router = APIRouter(prefix="/api", tags=["student"])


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
    student_name:  str       = Form(...),
    student_email: str       = Form(...),
    student_phone: str       = Form(""),
    phrase_id:     int       = Form(...),
    audio:         UploadFile = File(...),
    db:            Session   = Depends(get_db),
):
    """
    Accept student audio submission.
    Saves the audio file and stores a submission record in the database.
    """
    # Verify phrase exists
    phrase = db.query(Phrase).filter(Phrase.id == phrase_id).first()
    if not phrase:
        raise HTTPException(status_code=404, detail="Phrase not found")

    # Save file
    audio_url = await save_audio_file(audio)

    # Persist submission
    submission = Submission(
        student_name=student_name,
        student_email=student_email,
        student_phone=student_phone or None,
        phrase_id=phrase_id,
        audio_url=audio_url,
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)

    return {
        "success": True,
        "submission_id": submission.id,
        "message": "Recording submitted successfully. Thank you!",
    }
