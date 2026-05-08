import asyncio
from app.database.connection import SessionLocal
from app.database.models import Submission, Phrase
from app.routes.student import background_process_submission

def test():
    db = SessionLocal()
    # Find a submission or create one
    phrase = db.query(Phrase).first()
    if not phrase:
        print("No phrase found in DB")
        return
        
    sub = Submission(
        student_name="Test Silence",
        student_email="test@example.com",
        phrase_id=phrase.id,
        audio_url="test"
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    
    # Run background process
    # Generate silence.wav if not exists
    import wave, struct
    with wave.open("silence_test.wav", 'w') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(16000)
        for _ in range(16000 * 3):
            wav_file.writeframes(struct.pack('h', 0))
            
    # Process
    background_process_submission(sub.id, "silence_test.wav", phrase.romaji or "test")
    
    # Check result
    db.refresh(sub)
    print(f"Transcription: '{sub.transcription}'")
    print(f"Final Score: {sub.final_score}")
    print(f"Word Acc: {sub.word_accuracy}")
    print(f"Fluency: {sub.fluency_score}")
    print(f"Pronun: {sub.pronunciation_score}")
    print(f"Confidence: {sub.confidence}")

if __name__ == "__main__":
    test()
