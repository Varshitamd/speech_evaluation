"""
main.py – FastAPI application entry point.

Startup sequence:
  1. Create all PostgreSQL tables (via SQLAlchemy metadata).
  2. Seed a default phrase if the phrases table is empty.
  3. Mount /uploads as a static file directory.
  4. Register student and teacher routers.
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .core.config import settings
from .core.security import hash_password
from .database.connection import engine, SessionLocal, Base
from .database.models import Phrase, Teacher, Submission
from .routes import student, teacher

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Japanese Speech Evaluation API",
    description="Screening test platform for Japanese pronunciation evaluation.",
    version="1.0.0",
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Use "*" or specific list from settings if needed
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Static uploads ────────────────────────────────────────────────────────────
os.makedirs(settings.UPLOADS_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOADS_DIR), name="uploads")

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(student.router)
app.include_router(teacher.router)


# ── Startup ───────────────────────────────────────────────────────────────────
@app.on_event("startup")
def on_startup():
    # 1. Create tables
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # 2. Seed default phrase
        if db.query(Phrase).count() == 0:
            default_phrases = [
                Phrase(
                    japanese_text="こんにちは、はじめまして。ご飯を食べましたか？",
                    romaji="Konnichiwa, hajimemashite. Gohan wo tabemashita ka?",
                    english_meaning="Hello, how do you do? Did you eat food?",
                    level="Beginner",
                ),
                Phrase(
                    japanese_text="おはようございます。今日はいい天気ですね。",
                    romaji="Ohayou gozaimasu. Kyou wa ii tenki desu ne.",
                    english_meaning="Good morning. It is nice weather today, isn't it?",
                    level="Beginner",
                ),
                Phrase(
                    japanese_text="私は日本語を勉強しています。",
                    romaji="Watashi wa nihongo wo benkyou shite imasu.",
                    english_meaning="I am studying Japanese.",
                    level="Intermediate",
                ),
            ]
            db.add_all(default_phrases)
            db.commit()
            print("[OK] Seeded default phrases.")

        # 3. Seed default teacher (only if no teacher exists)
        if db.query(Teacher).count() == 0:
            default_teacher = Teacher(
                name="Admin Teacher",
                email="teacher@sakura.com",
                password_hash=hash_password("teacher123"),
            )
            db.add(default_teacher)
            db.commit()
            print("[OK] Seeded default teacher: teacher@sakura.com / teacher123")

    finally:
        db.close()


# ── Health check ──────────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/")
def root():
    return {
        "message": "Sakura Speak API is running!",
        "documentation": "/docs",
        "frontend": "Please visit http://localhost:5173 to use the application"
    }


@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    return ""
