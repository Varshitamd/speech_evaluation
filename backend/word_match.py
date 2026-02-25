from difflib import SequenceMatcher


def word_similarity(a, b):
    return SequenceMatcher(None, a, b).ratio()


def letter_match(ref_word, stu_word):
    letters = []
    max_len = max(len(ref_word), len(stu_word))

    correct = 0
    for i in range(max_len):
        r = ref_word[i] if i < len(ref_word) else ""
        s = stu_word[i] if i < len(stu_word) else ""

        status = "correct" if r == s and r != "" else "wrong"
        if status == "correct":
            correct += 1

        letters.append({
            "ref": r,
            "stu": s,
            "status": status
        })

    accuracy = (correct / max_len) * 100 if max_len else 0
    return round(accuracy, 2), letters


def analyze_words(ref_romaji, stu_romaji):
    ref_words = ref_romaji.split()
    stu_words = stu_romaji.split()

    results = []
    used_ref = set()
    matched_words = 0

    for stu in stu_words:
        best_match = None
        best_idx = None
        best_score = 0

        for i, ref in enumerate(ref_words):
            if i in used_ref:
                continue

            sim = word_similarity(ref, stu)
            if sim > best_score:
                best_score = sim
                best_match = ref
                best_idx = i

        if best_match and best_score >= 0.6:
            used_ref.add(best_idx)
            matched_words += 1
            letter_acc, letters = letter_match(best_match, stu)

            results.append({
                "ref_word": best_match,
                "stu_word": stu,
                "matched": True,
                "word_similarity": round(best_score * 100, 2),
                "letter_accuracy": letter_acc,
                "letters": letters
            })
        else:
            results.append({
                "ref_word": None,
                "stu_word": stu,
                "matched": False
            })

    total_words = len(ref_words)
    word_accuracy = (matched_words / total_words) * 100 if total_words else 0

    return round(word_accuracy, 2), matched_words, total_words, results
