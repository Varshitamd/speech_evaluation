# ──────────────────────────────────────────────────────
# Sakura Speak — API Configuration
# Change SUBMIT_ENDPOINT to your actual API endpoint URL
# ──────────────────────────────────────────────────────

SUBMIT_ENDPOINT = "https://your-screening-api.com/api/speech/submit"

# Fields sent (multipart/form-data):
#   student_name    → string
#   student_id      → string
#   phrase_japanese → string  (the phrase shown on screen)
#   audio           → file    (.wav recording)
