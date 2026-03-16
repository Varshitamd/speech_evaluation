from app.database.connection import SessionLocal
from app.database.models import Teacher
from app.core.security import hash_password

db = SessionLocal()
try:
    teachers = db.query(Teacher).all()
    print("CURRENT TEACHERS:")
    for t in teachers:
        print(f"Email: {t.email}, Name: {t.name}")
    
    if not any(t.email == "teacher@sakura.com" for t in teachers):
        print("\nFixing: teacher@sakura.com not found. Adding now...")
        new_t = Teacher(
            name="Admin Teacher",
            email="teacher@sakura.com",
            password_hash=hash_password("teacher123")
        )
        db.add(new_t)
        db.commit()
        print("Success: added teacher@sakura.com / teacher123")
    else:
        print("\nTeacher 'teacher@sakura.com' already exists. Resetting password just in case...")
        t = db.query(Teacher).filter(Teacher.email == "teacher@sakura.com").first()
        t.password_hash = hash_password("teacher123")
        db.commit()
        print("Success: Password reset to 'teacher123'")
finally:
    db.close()
