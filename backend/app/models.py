"""
models.py – SQLAlchemy ORM models for teachers, phrases, and submissions.
"""
from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey, func
)
from sqlalchemy.orm import relationship
from .database import Base


class Teacher(Base):
    __tablename__ = "teachers"

    id            = Column(Integer, primary_key=True, index=True)
    name          = Column(String(255), nullable=False)
    email         = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at    = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class Phrase(Base):
    __tablename__ = "phrases"

    id              = Column(Integer, primary_key=True, index=True)
    japanese_text   = Column(Text, nullable=False)
    english_meaning = Column(Text, nullable=False)
    level           = Column(String(50), default="Beginner")
    created_at      = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    submissions = relationship("Submission", back_populates="phrase")


class Submission(Base):
    __tablename__ = "submissions"

    id            = Column(Integer, primary_key=True, index=True)
    student_name  = Column(String(255), nullable=False)
    student_email = Column(String(255), nullable=False)
    student_phone = Column(String(50), nullable=True)
    phrase_id     = Column(Integer, ForeignKey("phrases.id"), nullable=False)
    audio_url     = Column(Text, nullable=False)
    submitted_at  = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Teacher evaluation fields (nullable until evaluated)
    score        = Column(Integer, nullable=True)
    feedback     = Column(Text, nullable=True)
    evaluated_at = Column(DateTime(timezone=True), nullable=True)

    phrase = relationship("Phrase", back_populates="submissions")

