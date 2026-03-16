
from app.database.connection import SessionLocal
from app.database.models import Phrase, Submission, Teacher
from app.core.security import hash_password

def reset_db():
    db = SessionLocal()
    try:
        # Delete submissions first due to FK constraints
        db.query(Submission).delete()
        db.query(Phrase).delete()
        
        # Add clean phrases
        db.add_all([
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
            )
        ])
        
        # Ensure a teacher exists
        if db.query(Teacher).count() == 0:
            db.add(Teacher(
                name="Sensei",
                email="teacher@sakura.com",
                password_hash=hash_password("teacher123")
            ))
            
        db.commit()
        print("Database reset and seeded with clean Japanese text.")
    except Exception as e:
        db.rollback()
        print(f"Error resetting DB: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    reset_db()
