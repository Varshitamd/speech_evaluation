from app.database import SessionLocal
from app.models import Phrase

db = SessionLocal()
try:
    print("Updating the first phrase...")
    # Get the first phrase
    phrase = db.query(Phrase).first()
    
    new_jp = "こんにちは、お元気ですか？"
    new_ro = "Konnichiwa, ogenki desu ka?"
    new_en = "Hello, how are you doing?"
    
    if phrase:
        phrase.japanese_text = new_jp
        phrase.romaji = new_ro
        phrase.english_meaning = new_en
        db.commit()
        print(f"Updated phrase ID {phrase.id}")
    else:
        # Create it if none exists
        new_phrase = Phrase(
            japanese_text=new_jp,
            romaji=new_ro,
            english_meaning=new_en,
            level="Beginner"
        )
        db.add(new_phrase)
        db.commit()
        print("Created new phrase as none existed.")
        
    print("DONE.")
finally:
    db.close()
