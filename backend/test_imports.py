import os
import sys

# Move up from the /tmp/ directory
sys.path.append(r"c:\Users\NAVIS HR\Desktop\speech_evaluation\speech_evaluation\backend")

try:
    from stt import transcribe_audio
    from romaji import japanese_to_romaji
    from word_match import analyze_words
    from pronunciation import pronunciation_score, fluency_score
    print("ALL AI MODULES LOADED SUCCESSFULLY")
except ImportError as e:
    print(f"IMPORT ERROR: {e}")
except Exception as e:
    print(f"OTHER ERROR: {e}")
