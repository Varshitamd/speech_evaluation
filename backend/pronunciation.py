def pronunciation_score(confidence):
    """
    Approximated pronunciation score based on Whisper confidence
    """
    score = max(min(confidence, 1.0), 0.0) * 100
    return round(score, 2)


def fluency_score(confidence, ref_length, stu_length):
    """
    Fluency is based on:
    - Speech confidence
    - Completeness of speech (length ratio)
    """
    length_ratio = min(stu_length / max(ref_length, 1), 1.0)
    score = (confidence * 0.7) + (length_ratio * 0.3)
    return round(score * 100, 2)

