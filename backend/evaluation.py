import difflib
import re
from janome.tokenizer import Tokenizer
import librosa
import numpy as np

# Initialize Janome Tokenizer
t = Tokenizer()

def normalize_japanese(text: str):
    """
    Remove punctuation and spaces from Japanese text.
    """
    if not text:
        return ""
    # Remove common punctuation
    text = re.sub(r'[、。！？\s\(\)（）「」『』]', '', text)
    return text

def calculate_levenshtein_similarity(s1: str, s2: str):
    """
    Calculate Levenshtein similarity score between 0 and 1.
    """
    if not s1 or not s2:
        return 0.0
    
    # Using difflib Ratio as a proxy for similarity
    return difflib.SequenceMatcher(None, s1, s2).ratio()

def get_word_errors(expected: str, spoken: str):
    """
    Identify missing or mispronounced words.
    """
    # Tokenize both phrases
    expected_tokens = [token.surface for token in t.tokenize(expected)]
    spoken_tokens = [token.surface for token in t.tokenize(spoken)]
    
    # Use SequenceMatcher to find differences
    matcher = difflib.SequenceMatcher(None, expected_tokens, spoken_tokens)
    
    errors = []
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == 'replace':
            # Words in expected replaced by different words in spoken
            for i in range(i1, i2):
                errors.append({
                    "type": "mispronounced",
                    "expected": expected_tokens[i],
                    "got": " ".join(spoken_tokens[j1:j2]) if j1 < j2 else ""
                })
        elif tag == 'delete':
            # Words in expected missing in spoken
            for i in range(i1, i2):
                errors.append({
                    "type": "missing",
                    "expected": expected_tokens[i]
                })
        elif tag == 'insert':
            # Extra words in spoken
            for j in range(j1, j2):
                errors.append({
                    "type": "extra",
                    "got": spoken_tokens[j]
                })
                
    return errors

def estimate_fluency(audio_path: str, transcript: str):
    """
    Estimate fluency based on duration and word count.
    Basic implementation: words per second.
    """
    try:
        # Load audio to get duration
        y, sr = librosa.load(audio_path)
        duration = librosa.get_duration(y=y, sr=sr)
        
        if duration == 0:
            return 0.0
        
        # Count tokens
        tokens = list(t.tokenize(transcript))
        word_count = len(tokens)
        
        # A simple heuristic for fluency (words per second)
        # Normal speaking rate is ~2-4 words/sec for many languages.
        # Let's normalize to a 0-1 score.
        wps = word_count / duration
        
        # Simple normalization: 3 wps = 1.0 score
        score = min(wps / 3.0, 1.0)
        return float(round(score, 2))
    except Exception as e:
        print(f"Error calculating fluency: {e}")
        return 0.5 # Default middle score

def evaluate_pronunciation(expected_phrase: str, transcript: str, audio_path: str):
    """
    Perform full evaluation pipeline.
    """
    norm_expected = normalize_japanese(expected_phrase)
    norm_spoken = normalize_japanese(transcript)
    
    accuracy = calculate_levenshtein_similarity(norm_expected, norm_spoken)
    errors = get_word_errors(norm_expected, norm_spoken)
    fluency = estimate_fluency(audio_path, transcript)
    
    return {
        "transcript": transcript,
        "accuracy_score": float(round(accuracy, 2)),
        "fluency_score": fluency,
        "pronunciation_errors": errors
    }
