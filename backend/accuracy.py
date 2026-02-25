from difflib import SequenceMatcher


def accuracy_score(ref_romaji, stu_romaji):
    score = SequenceMatcher(None, ref_romaji, stu_romaji).ratio()
    return round(score * 100, 2)
