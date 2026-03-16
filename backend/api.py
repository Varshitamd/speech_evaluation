import sys
import os
import json
from datetime import datetime

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

# ---------------------------------------------------------------------------
# Path setup so backend modules are importable when run from project root
# ---------------------------------------------------------------------------
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.stt import transcribe_audio
from backend.romaji import japanese_to_romaji
from backend.word_match import analyze_words
from backend.pronunciation import pronunciation_score, fluency_score
from backend.database import init_db, save_submission, get_all_submissions, get_submissions_by_student, get_submission_detail
from backend.s3_utils import upload_audio_to_s3

# ---------------------------------------------------------------------------
# Load reference phrases from JSON
# ---------------------------------------------------------------------------
PHRASES_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "phrases.json")

def load_phrases():
    try:
        with open(PHRASES_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return [{"id": 1, "japanese": "はじめまして", "romaji": "hajimemashite", "english": "Nice to meet you.", "difficulty": "Beginner"}]

PHRASES = load_phrases()

# ---------------------------------------------------------------------------
# FastAPI App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Sakura Speak API",
    description="Speech evaluation backend for the Japanese screening portal.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TEMP_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "temp_audio")


# ---------------------------------------------------------------------------
# Startup
# ---------------------------------------------------------------------------
@app.on_event("startup")
async def startup_event():
    init_db()
    os.makedirs(TEMP_DIR, exist_ok=True)
    print("Sakura Speak API started. DB initialised.")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/phrases")
def get_phrases():
    """Return all available reference phrases."""
    return {"phrases": PHRASES}


@app.get("/api/phrases/{phrase_id}")
def get_phrase(phrase_id: int):
    """Return a single phrase by ID."""
    phrase = next((p for p in PHRASES if p["id"] == phrase_id), None)
    if not phrase:
        raise HTTPException(status_code=404, detail="Phrase not found")
    return phrase


@app.post("/api/submit")
async def submit_recording(
    student_name: str = Form(...),
    student_id:   str = Form(...),
    phrase_id:    int = Form(...),
    audio:        UploadFile = File(...),
):
    """
    Accepts a student's recorded audio, evaluates pronunciation against the
    reference phrase, stores the result in the database, and returns scores.
    """
    # ── 1. Save audio file ─────────────────────────────────────────────────
    timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
    safe_id = "".join(c for c in student_id if c.isalnum() or c in ("_", "-"))
    filename  = f"{safe_id}_{timestamp_str}.wav"
    audio_path = os.path.join(TEMP_DIR, filename)

    with open(audio_path, "wb") as f:
        f.write(await audio.read())

    # ── 2. Get reference phrase ────────────────────────────────────────────
    phrase = next((p for p in PHRASES if p["id"] == phrase_id), PHRASES[0])
    ref_jp    = phrase["japanese"]
    ref_romaji = phrase.get("romaji") or japanese_to_romaji(ref_jp)

    # ── 3. Transcribe student audio ────────────────────────────────────────
    try:
        stu_jp, confidence = transcribe_audio(audio_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")

    stu_romaji = japanese_to_romaji(stu_jp)

    # ── 4. Score ───────────────────────────────────────────────────────────
    word_acc, matched, total, details = analyze_words(ref_romaji, stu_romaji)
    pronun  = pronunciation_score(confidence)
    fluency = fluency_score(confidence, len(ref_romaji.split()), len(stu_romaji.split()))
    final   = round(0.5 * word_acc + 0.3 * fluency + 0.2 * pronun, 1)

    # ── 4.5 Upload to S3 ───────────────────────────────────────────────────
    s3_url = upload_audio_to_s3(audio_path, object_name=filename)
    final_audio_path = s3_url if s3_url else audio_path

    # ── 5. Persist ─────────────────────────────────────────────────────────
    submission_id = save_submission({
        "student_name":    student_name,
        "student_id":      student_id,
        "phrase_id":       phrase_id,
        "phrase_japanese": ref_jp,
        "transcription":   stu_jp,
        "romaji_ref":      ref_romaji,
        "romaji_stu":      stu_romaji,
        "word_accuracy":   word_acc,
        "fluency":         round(fluency, 2),
        "pronunciation":   round(pronun, 2),
        "final_score":     final,
        "confidence":      round(confidence, 4),
        "audio_path":      final_audio_path,
        "timestamp":       datetime.now().isoformat(),
    })

    return {
        "success":       True,
        "submission_id": submission_id,
        "scores": {
            "word_accuracy": word_acc,
            "fluency":       round(fluency, 1),
            "pronunciation": round(pronun, 1),
            "final_score":   final,
        },
        "transcription": stu_jp,
        "romaji":        stu_romaji,
        "word_details":  details,
    }


# ── Teacher endpoints ──────────────────────────────────────────────────────

@app.get("/api/results")
def get_results():
    """Return all student submissions (teacher view)."""
    return {"submissions": get_all_submissions()}


@app.get("/api/results/student/{student_id}")
def get_student_results(student_id: str):
    """Return all submissions for a specific student."""
    return {"submissions": get_submissions_by_student(student_id)}


@app.get("/api/results/detail/{submission_id}")
def get_detail(submission_id: int):
    """Return full detail of a single submission."""
    row = get_submission_detail(submission_id)
    if not row:
        raise HTTPException(status_code=404, detail="Submission not found")
    return row


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    uvicorn.run("backend.api:app", host="0.0.0.0", port=8000, reload=True)
