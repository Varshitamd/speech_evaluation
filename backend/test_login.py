from app.database import SessionLocal
from app.models import Teacher
from app.auth import verify_password, hash_password

email = "teacher@sakura.com"
password = "teacher123"

db = SessionLocal()
try:
    teacher = db.query(Teacher).filter(Teacher.email == email).first()
    if not teacher:
        print(f"Teacher {email} not found!")
    else:
        print(f"Teacher found: {teacher.name}")
        is_ok = verify_password(password, teacher.password_hash)
        print(f"Password verification: {is_ok}")
        
        # Test hashing again
        new_hash = hash_password(password)
        print(f"Verification of fresh hash: {verify_password(password, new_hash)}")
finally:
    db.close()
