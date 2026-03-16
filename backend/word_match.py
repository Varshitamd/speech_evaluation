from difflib import SequenceMatcher


def word_similarity(a, b):
    return SequenceMatcher(None, a, b).ratio()


def letter_match(ref_word: str, stu_word: str):
    r_str = str(ref_word) if ref_word is not None else ""
    s_str = str(stu_word) if stu_word is not None else ""
    letters = []
    
    r_len = len(r_str)
    s_len = len(s_str)
    m_len = r_len if r_len > s_len else s_len

    statuses = []
    for i in range(m_len):
        r = r_str[i] if i < r_len else ""
        s = s_str[i] if i < s_len else ""
        statuses.append("correct" if r == s and r != "" else "wrong")
        letters.append({"ref": r, "stu": s, "status": statuses[-1]})

    count = sum(1 for status in statuses if status == "correct")

    acc = (float(count) / float(m_len)) * 100.0 if m_len > 0 else 0.0
    return round(acc, 2), letters


def analyze_words(ref_romaji, stu_romaji):
    ref_romaji = str(ref_romaji) if ref_romaji is not None else ""
    stu_romaji = str(stu_romaji) if stu_romaji is not None else ""
    ref_words = ref_romaji.lower().split()
    stu_words = stu_romaji.lower().split()

    results = []
    used_stu = set()
    total_similarity = 0.0

    for i, ref in enumerate(ref_words):
        best_match = None
        best_idx = None
        best_score = 0

        for j, stu in enumerate(stu_words):
            if j in used_stu:
                continue

            sim = word_similarity(ref, stu)
            if sim > best_score:
                best_score = sim
                best_match = stu
                best_idx = j

        # We still use a 0.4 threshold to consider it a "match attempt",
        # but the accuracy will be based on the actual similarity score.
        if best_match and best_score >= 0.4:
            used_stu.add(best_idx)
            total_similarity += best_score
            letter_acc, letters = letter_match(ref, best_match)

            results.append({
                "ref_word": ref,
                "stu_word": best_match,
                "matched": True,
                "word_similarity": round(best_score * 100, 2),
                "letter_accuracy": letter_acc,
                "letters": letters
            })
        else:
            results.append({
                "ref_word": ref,
                "stu_word": None,
                "matched": False,
                "word_similarity": 0.0
            })

    total_words = len(ref_words)
    # word_accuracy is now the average similarity of all words in the reference
    word_accuracy = (total_similarity / total_words) * 100 if total_words else 0
    
    # matched_words for legacy count
    matched_words = sum(1 for r in results if r["matched"] and r["word_similarity"] >= 60)

    return round(word_accuracy, 2), matched_words, total_words, results
