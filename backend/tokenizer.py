from janome.tokenizer import Tokenizer
import re

tokenizer = Tokenizer()

def normalize_text(text):
    if not text:
        return ""
    text = str(text)
    text = re.sub(r"[、。]", "", text)
    text = text.strip()
    return text

def tokenize(text):
    text = normalize_text(text)
    if not text:
        return []
    tokens = tokenizer.tokenize(text)
    return [t.surface for t in tokens]
