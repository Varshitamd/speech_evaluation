# ──────────────────────────────────────────────────────
# Sakura Speak — API Configuration
# ──────────────────────────────────────────────────────

API_BASE_URL = "http://localhost:8000"
SUBMIT_ENDPOINT = f"{API_BASE_URL}/api/submit"

# Fields sent (multipart/form-data):
#   student_name    → string
#   student_id      → string
#   phrase_id       → integer
#   audio           → file    (.wav recording)
