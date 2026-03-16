"""
schemas.py – Pydantic request/response schemas.
"""
from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr


# ── Phrase ────────────────────────────────────────────────────────────────────

class PhraseOut(BaseModel):
    id: int
    japanese_text: str
    romaji: str = ""
    english_meaning: str
    level: str

    class Config:
        from_attributes = True


# ── Submission ────────────────────────────────────────────────────────────────

class SubmissionCreate(BaseModel):
    student_name: str
    student_email: str
    student_phone: Optional[str] = None
    phrase_id: int


class EvaluationIn(BaseModel):
    score: int
    feedback: Optional[str] = None


class SubmissionOut(BaseModel):
    id: int
    student_name: str
    student_email: str
    student_phone: Optional[str]
    phrase_id: int
    audio_url: str
    submitted_at: datetime
    score: Optional[int]
    feedback: Optional[str]
    evaluated_at: Optional[datetime]
    # Automatic AI analysis data
    transcription: Optional[str] = None
    romaji_stu: Optional[str] = None
    word_accuracy: Optional[int] = None
    fluency_score: Optional[int] = None
    pronunciation_score: Optional[int] = None
    final_score: Optional[int] = None
    confidence: Optional[int] = None

    # Joined data from Phrase
    japanese_text: Optional[str] = None
    english_meaning: Optional[str] = None

    class Config:
        from_attributes = True


# ── Teacher auth ──────────────────────────────────────────────────────────────

class TeacherLogin(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
