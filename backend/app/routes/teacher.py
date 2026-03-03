"""
routes/teacher.py – Protected teacher-facing routes.
  POST /api/teacher/login              → returns JWT
  GET  /api/teacher/submissions        → list all submissions (with phrase text)
  PUT  /api/teacher/evaluate/{id}      → save score + feedback
"""
from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Teacher, Submission, Phrase
from ..schemas import TeacherLogin, Token, EvaluationIn
from ..auth import verify_password, create_access_token
from ..dependencies import get_current_teacher

router = APIRouter(prefix="/api/teacher", tags=["teacher"])


# ── POST /api/teacher/login ───────────────────────────────────────────────────

@router.post("/login", response_model=Token)
def login(payload: TeacherLogin, db: Session = Depends(get_db)):
    """Authenticate a teacher and return a JWT access token."""
    teacher = db.query(Teacher).filter(Teacher.email == payload.email).first()
    if not teacher or not verify_password(payload.password, teacher.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = create_access_token({"sub": teacher.email, "name": teacher.name})
    return {"access_token": token, "token_type": "bearer"}


# ── GET /api/teacher/submissions ──────────────────────────────────────────────

@router.get("/submissions")
def get_submissions(
    db: Session = Depends(get_db),
    current_teacher: str = Depends(get_current_teacher),
):
    """Return all submissions joined with their phrase's text."""
    rows = (
        db.query(Submission, Phrase)
        .join(Phrase, Submission.phrase_id == Phrase.id)
        .order_by(Submission.submitted_at.desc())
        .all()
    )

    results = []
    for sub, phrase in rows:
        results.append({
            "id":            sub.id,
            "student_name":  sub.student_name,
            "student_email": sub.student_email,
            "student_phone": sub.student_phone,
            "phrase_id":     sub.phrase_id,
            "japanese_text": phrase.japanese_text,
            "english_meaning": phrase.english_meaning,
            "audio_url":     sub.audio_url,
            "submitted_at":  sub.submitted_at.isoformat(),
            "score":         sub.score,
            "feedback":      sub.feedback,
            "evaluated_at":  sub.evaluated_at.isoformat() if sub.evaluated_at else None,
        })
    return {"submissions": results}


# ── PUT /api/teacher/evaluate/{submission_id} ─────────────────────────────────

@router.put("/evaluate/{submission_id}")
def evaluate_submission(
    submission_id: int,
    payload: EvaluationIn,
    db: Session = Depends(get_db),
    current_teacher: str = Depends(get_current_teacher),
):
    """Save a teacher's score and feedback for a submission."""
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")

    if not (0 <= payload.score <= 10):
        raise HTTPException(status_code=422, detail="Score must be between 0 and 10")

    sub.score        = payload.score
    sub.feedback     = payload.feedback
    sub.evaluated_at = datetime.utcnow()
    db.commit()
    db.refresh(sub)

    return {"success": True, "submission_id": sub.id, "score": sub.score}
