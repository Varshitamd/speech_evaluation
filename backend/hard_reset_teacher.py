from app.database import SessionLocal
from app.models import Teacher
from app.auth import hash_password

db = SessionLocal()
try:
    print("Deleting all existing teachers...")
    db.query(Teacher).delete()
    db.commit()
    
    print("Creating fresh teacher: teacher@sakura.com / teacher123")
    new_t = Teacher(
        name="Sensei",
        email="teacher@sakura.com",
        password_hash=hash_password("teacher123")
    )
    db.add(new_t)
    db.commit()
    print("DONE.")
finally:
    db.close()
