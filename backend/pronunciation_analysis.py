from difflib import SequenceMatcher


def similarity(a, b):
    return SequenceMatcher(None, a, b).ratio()


def letter_level_diff(ref_word, stu_word):
    """
    Compare each letter and mark mistakes
    """
    ref = list(ref_word)
    stu = list(stu_word)
    max_len = max(len(ref), len(stu))

    result = []

    for i in range(max_len):
        r = ref[i] if i < len(ref) else ""
        s = stu[i] if i < len(stu) else ""

        if r == s:
            result.append({
                "ref": r,
                "stu": s,
                "status": "correct"
            })
        else:
            result.append({
                "ref": r,
                "stu": s,
                "status": "incorrect"
            })

    return result


def word_level_analysis(ref_romaji, stu_romaji):
    ref_words = ref_romaji.split()
    stu_words = stu_romaji.split()

    analysis = []

    for i, ref_word in enumerate(ref_words):
        stu_word = stu_words[i] if i < len(stu_words) else ""
        sim = similarity(ref_word, stu_word)

        entry = {
            "ref_word": ref_word,
            "stu_word": stu_word,
            "similarity": round(sim * 100, 2),
            "matched": sim >= 0.7
        }

        # If single word OR weak match → do letter analysis
        if len(ref_words) == 1 or sim < 0.9:
            entry["letters"] = letter_level_diff(ref_word, stu_word)

        analysis.append(entry)

    return analysis
