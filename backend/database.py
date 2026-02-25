import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "sakura_speak.db")


def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("""
        CREATE TABLE IF NOT EXISTS submissions (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            student_name    TEXT    NOT NULL,
            student_id      TEXT    NOT NULL,
            phrase_id       INTEGER NOT NULL,
            phrase_japanese TEXT,
            transcription   TEXT,
            romaji_ref      TEXT,
            romaji_stu      TEXT,
            word_accuracy   REAL,
            fluency         REAL,
            pronunciation   REAL,
            final_score     REAL,
            confidence      REAL,
            audio_path      TEXT,
            timestamp       TEXT
        )
    """)
    conn.commit()
    conn.close()


def save_submission(data: dict) -> int:
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute(
        """
        INSERT INTO submissions
            (student_name, student_id, phrase_id, phrase_japanese, transcription,
             romaji_ref, romaji_stu, word_accuracy, fluency, pronunciation,
             final_score, confidence, audio_path, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            data["student_name"], data["student_id"], data["phrase_id"],
            data["phrase_japanese"], data["transcription"],
            data["romaji_ref"], data["romaji_stu"],
            data["word_accuracy"], data["fluency"], data["pronunciation"],
            data["final_score"], data["confidence"],
            data["audio_path"], data["timestamp"],
        ),
    )
    submission_id = c.lastrowid
    conn.commit()
    conn.close()
    return submission_id


def get_all_submissions() -> list:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute("SELECT * FROM submissions ORDER BY timestamp DESC")
    rows = [dict(row) for row in c.fetchall()]
    conn.close()
    return rows


def get_submissions_by_student(student_id: str) -> list:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute(
        "SELECT * FROM submissions WHERE student_id = ? ORDER BY timestamp DESC",
        (student_id,),
    )
    rows = [dict(row) for row in c.fetchall()]
    conn.close()
    return rows


def get_submission_detail(submission_id: int) -> dict | None:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute("SELECT * FROM submissions WHERE id = ?", (submission_id,))
    row = c.fetchone()
    conn.close()
    return dict(row) if row else None
