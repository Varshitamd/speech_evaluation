import sys
import os
from sqlalchemy.orm import Session
from app.database.connection import SessionLocal, engine, Base
from app.database.models import Teacher
from app.core.security import hash_password

def create_teacher(name, email, password):
    # Ensure tables exist
    Base.metadata.create_all(bind=engine)
    
    db: Session = SessionLocal()
    try:
        # Check if email exists
        existing = db.query(Teacher).filter(Teacher.email == email).first()
        if existing:
            print(f"Error: Teacher with email {email} already exists.")
            return

        new_teacher = Teacher(
            name=name,
            email=email,
            password_hash=hash_password(password)
        )
        db.add(new_teacher)
        db.commit()
        print(f"Successfully created teacher: {name} ({email})")
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    if len(sys.argv) != 4:
        print("Usage: python create_teacher.py <name> <email> <password>")
        print("Example: python create_teacher.py 'John Doe' 'john@example.com' 'mypassword123'")
    else:
        create_teacher(sys.argv[1], sys.argv[2], sys.argv[3])
