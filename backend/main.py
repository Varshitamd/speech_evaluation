from fastapi import FastAPI, UploadFile, File, Form, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
import os
import uuid
import datetime

from .database import engine, Base, get_db
from .models import Student, Phrase, Recording
from .whisper_model import transcribe_audio
from .evaluation import evaluate_pronunciation
from .s3_utils import upload_audio_to_s3

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Japanese Speech Pronunciation Evaluation")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads directory if it doesn't exist
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Mount uploads static folder
app.mount("/audio", StaticFiles(directory=UPLOAD_DIR), name="audio")

@app.post("/submit-audio")
async def submit_audio(
    student_name: str = Form(...),
    email: str = Form(...),
    phrase_id: int = Form(...),
    audio_file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # 1. Get or create student
    student = db.query(Student).filter(Student.email == email).first()
    if not student:
        student = Student(name=student_name, email=email)
        db.add(student)
        db.commit()
        db.refresh(student)

    # 2. Get phrase
    phrase = db.query(Phrase).filter(Phrase.id == phrase_id).first()
    if not phrase:
        raise HTTPException(status_code=404, detail="Phrase not found")

    # 3. Save audio file with unique filename
    file_ext = os.path.splitext(audio_file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    audio_path = os.path.join(UPLOAD_DIR, unique_filename)
    
    with open(audio_path, "wb") as buffer:
        buffer.write(await audio_file.read())

    # 4. Transcribe using Whisper
    try:
        transcript = transcribe_audio(audio_path)
    except Exception as e:
        print(f"Whisper Error: {e}")
        transcript = "[Error during transcription]"

    # 5. Evaluate pronunciation
    evaluation = evaluate_pronunciation(phrase.phrase_text, transcript, audio_path)

    # 6. Upload to S3
    s3_url = upload_audio_to_s3(audio_path, object_name=unique_filename)
    if not s3_url:
        # Fallback to local path if upload fails, or handle as error
        db_audio_path = f"/audio/{unique_filename}"
    else:
        db_audio_path = s3_url
        # Optional: Remove local file after successful upload to save space
        try:
            os.remove(audio_path)
        except Exception as e:
            print(f"Error removing local file: {e}")

    # 7. Store in DB
    recording = Recording(
        student_id=student.id,
        phrase_id=phrase.id,
        audio_path=db_audio_path,
        transcript=transcript,
        accuracy_score=evaluation["accuracy_score"],
        fluency_score=evaluation["fluency_score"],
        pronunciation_errors=evaluation["pronunciation_errors"]
    )
    db.add(recording)
    db.commit()
    db.refresh(recording)

    return {
        "status": "success",
        "recording_id": recording.id,
        "evaluation": evaluation
    }

@app.get("/teacher/recordings")
async def get_recordings(db: Session = Depends(get_db)):
    recordings = db.query(Recording).all()
    results = []
    for r in recordings:
        results.append({
            "id": r.id,
            "student_name": r.student.name,
            "phrase": r.phrase.phrase_text,
            "transcript": r.transcript,
            "accuracy": r.accuracy_score,
            "fluency": r.fluency_score,
            "audio_path": r.audio_path
        })
    return results

@app.get("/teacher/recording/{id}")
async def get_recording_detail(id: int, db: Session = Depends(get_db)):
    r = db.query(Recording).filter(Recording.id == id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Recording not found")
        
    return {
        "audio_playback_url": r.audio_path,
        "transcript": r.transcript,
        "expected_phrase": r.phrase.phrase_text,
        "mispronounced_words": [e for e in r.pronunciation_errors if e.get("type") == "mispronounced"]
    }

# Seed endpoint for phrases (helper)
@app.post("/seed-phrases")
async def seed_phrases(db: Session = Depends(get_db)):
    phrases = [
        {"phrase_text": "こんにちは", "romaji": "Konnichiwa", "meaning": "Hello", "difficulty_level": "Beginner"},
        {"phrase_text": "ありがとうございます", "romaji": "Arigatou gozaimasu", "meaning": "Thank you", "difficulty_level": "Beginner"},
        {"phrase_text": "日本語を勉強しています", "romaji": "Nihongo o benkyou shiteimasu", "meaning": "I am studying Japanese", "difficulty_level": "Intermediate"}
    ]
    for p_data in phrases:
        p = db.query(Phrase).filter(Phrase.phrase_text == p_data["phrase_text"]).first()
        if not p:
            db.add(Phrase(**p_data))
    db.commit()
    return {"status": "seeded"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
