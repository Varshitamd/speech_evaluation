from app.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    print("Dropping submissions table to update schema...")
    conn.execute(text("DROP TABLE IF EXISTS submissions CASCADE"))
    conn.commit()
    print("Done. Tables will be recreated on next startup.")
