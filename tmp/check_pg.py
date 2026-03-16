import psycopg2
try:
    conn = psycopg2.connect("postgresql://postgres:123456789@localhost:5432/speech_evaluation")
    print("SUCCESS")
    conn.close()
except Exception as e:
    print(f"FAILED: {e}")
