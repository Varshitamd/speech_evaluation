# Speech Evaluation Accuracy Calculation & Improvement Guide

## 1. How is Accuracy Calculated?

The system calculates various scores based on the student's audio recording and Whisper AI's transcription / confidence.

### A. Word Accuracy (Word Match)
Located in `backend/word_match.py`.
- First, both the expected phrase and the student's transcription are converted into Romaji (romanized phonetic alphabet) and split into words based on spaces.
- For each reference word, the system tries to find the most "similar" student word using `difflib.SequenceMatcher.ratio()`.
- **Score Calculation:** If the best match similarity is at least 40% (`0.4`), that fraction is added to a running total. If a word has no match >=40%, it scores `0`. The final `Word Accuracy` is `(total_similarity_sum / total_reference_words) * 100`.

### B. Fluency Metric
Located in `backend/pronunciation.py`.
- **Fluency Score = `(Whisper Confidence * 0.7) + (Length Ratio * 0.3)`**
- `Length Ratio` calculates the ratio of the number of words the student spoke to the number of expected words. If the student spoke fewer words, this drops. If they spoke more, it maxes out at 1.0 (100%).

### C. Phonetic Core / System Trust (Pronunciation Score)
Located in `backend/pronunciation.py`.
- **Pronunciation Score = `Whisper Confidence * 100`**
- This entirely depends on how confident the Whisper model feels about its transcription.

### D. Final Combined AI Score
Located in `backend/app/routes/student.py`.
- **Final Score = `(0.5 * Word Accuracy) + (0.3 * Fluency) + (0.2 * Pronunciation)`**

---

## 2. Why is it showing such a low accuracy?

1. **Strict Romaji Matching:** A slight spelling difference in Romaji drastically reduces the word match score. For example, "ohayou" matched with "ohayo" (missing 'u') gives a ratio of `0.83` (83%), losing 17% immediately.
2. **Space Dependencies:** If Whisper transcribes "ohayou gozaimasu" as one combined word "ohayougozaimasu", the space split fails, leading to one word skipping and another getting a very poor match ratio.
3. **Word Discard Penalty:** Any mismatch that drops below the 40% threshold scores `0%` for that word, heavily dragging down the average word accuracy.
4. **Non-Native Accents drop AI Confidence:** Whisper models assign lower confidence scores to non-native speakers, even if correct. Because "Phonetic Core" and "Fluency" heavily rely on Whisper confidence, both take a direct hit.

---

## 3. How to Increase the Accuracy Score?

To make the scoring more forgiving and realistic for a language learner, you can make the following code adjustments:

### 1. Improve the Word Matching Algorithm (`backend/word_match.py`)
- Change the calculation so that it compares character-by-character continuously rather than heavily depending on spaces.
- Lower the strict penalty for mismatched spelling (e.g., using phonetic-phoneme matching instead of straightforward letter matching).

```python
# Instead of taking the ratio directly, add a "floor" padding for close matches
sim = word_similarity(ref, stu)
if sim >= 0.8: # Very close match
    sim = 1.0  # Give full points
elif sim >= 0.6:
    sim += 0.1 # Boost the ratio
```

### 2. Pre-process Romaji to normalize text (`backend/word_match.py`)
- Standardize long vowels so they don't break the string matching. (e.g., convert `ō` and `ou` uniformly to `o`).
- Remove punctuation entirely before calculation.

### 3. Provide "Initial Prompts" to Whisper (`backend/stt.py`)
- Pass the expected phrase directly into Whisper as an `initial_prompt` or `prompt` argument. This forces Whisper to "expect" those words, increasing both transcription accuracy and confidence scores!

### 4. Adjust the Formula Weightings or Curves (`backend/pronunciation.py`)
Since Whisper naturally gives lower confidence to non-native learners:
```python
# Boost base confidence using a curve (e.g., square root) to bump lower scores higher
def pronunciation_score(confidence):
    boosted_confidence = confidence ** 0.5 
    score = max(min(boosted_confidence, 1.0), 0.0) * 100
    return round(score, 2)
```
This mathematical boost ensures that a 0.6 confidence model prediction translates to ~0.77 (77%) rather than a raw 60%, compensating for the non-native accent penalty.
