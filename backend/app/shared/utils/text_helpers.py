import re

try:
    from pykakasi import kakasi
    kks = kakasi()
    _NEW_API = True
except Exception:
    kks = None
    _NEW_API = False


def japanese_to_romaji(text: str) -> str:
    """
    Convert Japanese (Hiragana / Katakana / Kanji) to Hepburn Romaji.
    Supports both pykakasi 1.x (old) and 2.x (new) APIs.
    """
    if not text or not text.strip():
        return ""

    if kks is None:
        return text  # fallback: return as-is if library unavailable

    if _NEW_API:
        # pykakasi 2.x API
        result = kks.convert(text)
        romaji = " ".join(item["hepburn"] for item in result if item.get("hepburn")).lower()
    else:
        # pykakasi 1.x API (legacy)
        romaji = kks.getConverter().do(text).lower()

    # Post-processing for common "errors" in Hepburn conversion (especially particles)
    # 1. Particles: 'ha' -> 'wa' in specific greetings
    romaji = romaji.replace("konnichiha", "konnichiwa")
    romaji = romaji.replace("konbanha", "konbanwa")
    
    # 2. Particle 'wo' -> 'o' (common in Hepburn)
    romaji = romaji.replace(" wo ", " o ")
    if romaji.endswith(" wo"):
        romaji = romaji[:-3] + " o"

    # Strip Japanese punctuation
    romaji = re.sub(r"[。、！？「」・…ー]", "", romaji)
    # Strip digits
    romaji = re.sub(r"\d+", "", romaji)
    # Collapse extra whitespace
    romaji = re.sub(r"\s+", " ", romaji).strip()

    return romaji
