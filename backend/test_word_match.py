from app.features.evaluation import word_match

def test():
    ref = "arigatou gozaimasu"
    stu = "go shichou arigatou gozaimashita"
    word_acc, matched, total, details = word_match.analyze_words(ref, stu)
    print(f"word_acc: {word_acc}")
    print(f"details: {details}")

if __name__ == "__main__":
    test()
