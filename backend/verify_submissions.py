from sqlalchemy import create_engine, text
import os
import sys

# Ensure backend root is in path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

from app.core.config import settings

def verify_latest_submissions():
    print("--- Checking PostgreSQL for Latest Submissions ---")
    engine = create_engine(settings.DATABASE_URL)
    
    query = text("""
        SELECT id, student_name, audio_url, submitted_at 
        FROM submissions 
        ORDER BY submitted_at DESC 
        LIMIT 5
    """)
    
    try:
        with engine.connect() as conn:
            result = conn.execute(query)
            rows = result.fetchall()
            
            if not rows:
                print("No submissions found in the database.")
                return

            print(f"{'ID':<5} | {'Student':<15} | {'URL'}")
            print("-" * 80)
            for row in rows:
                # Check if it's an S3 URL or a local path
                url_type = "[CLOUD S3]" if "amazonaws.com" in row.audio_url else "[LOCAL]"
                print(f"{row.id:<5} | {row.student_name:<15} | {url_type}: {row.audio_url}")
                
    except Exception as e:
        print(f"[ERROR] Database connection failed: {e}")

if __name__ == "__main__":
    verify_latest_submissions()
