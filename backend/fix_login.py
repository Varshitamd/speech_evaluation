from app.database.connection import SessionLocal
from app.database.models import Teacher
from app.core.security import hash_password

db = SessionLocal()
try:
    print("--- TEACHER DEBUG ---")
    teachers = db.query(Teacher).all()
    for t in teachers:
        print(f"DEBUG: Found user: '{t.email}'")
        if t.email.strip().lower() == "teacher@sakura.com":
            print(f"UPDATING '{t.email}' to standardized 'teacher@sakura.com'")
            t.email = "teacher@sakura.com"
            t.password_hash = hash_password("teacher123")
            db.commit()
            print("SUCCESS: Standardized email and set password to 'teacher123'")
    
    if not any(t.email == "teacher@sakura.com" for t in teachers):
        print("MISSING: Adding 'teacher@sakura.com' now.")
        new_t = Teacher(
            name="Admin Teacher",
            email="teacher@sakura.com",
            password_hash=hash_password("teacher123")
        )
        db.add(new_t)
        db.commit()
        print("SUCCESS: Created teacher@sakura.com")
finally:
    db.close()
    print("--- DONE ---")
