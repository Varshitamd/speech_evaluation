"""
create_db.py – Run this ONCE to create the 'speech_evaluation' database.
Usage (from backend\ folder with venv active):
    python create_db.py
"""
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

# ── Connection settings (must match your .env) ────────────────────────────────
HOST     = "localhost"
PORT     = 5432
USER     = "postgres"
PASSWORD = "123456789"
DB_NAME  = "speech_evaluation"

print(f"Connecting to PostgreSQL as '{USER}'...")

try:
    # Connect to the default 'postgres' database to issue CREATE DATABASE
    conn = psycopg2.connect(
        host=HOST,
        port=PORT,
        user=USER,
        password=PASSWORD,
        dbname="postgres",
    )
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cur = conn.cursor()

    # Check if it already exists
    cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (DB_NAME,))
    exists = cur.fetchone()

    if exists:
        print(f"✅ Database '{DB_NAME}' already exists. Nothing to do.")
    else:
        cur.execute(f'CREATE DATABASE "{DB_NAME}"')
        print(f"✅ Database '{DB_NAME}' created successfully!")

    cur.close()
    conn.close()
    print("\nNow run the backend:")
    print("  uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload")

except psycopg2.OperationalError as e:
    print(f"\n❌ Could not connect to PostgreSQL: {e}")
    print("\nMake sure:")
    print("  1. PostgreSQL is running (check Services in Task Manager)")
    print("  2. Your password is correct (currently set to '123456789')")
    print("  3. PostgreSQL is on port 5432")
