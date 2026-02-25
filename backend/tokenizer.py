from sudachipy import dictionary
import re

tokenizer = dictionary.Dictionary().create()

def normalize_text(text):
    text = re.sub(r"[、。]", "", text)
    text = text.strip()
    return text

def tokenize(text):
    text = normalize_text(text)
    tokens = tokenizer.tokenize(text)
    return [t.surface() for t in tokens]
