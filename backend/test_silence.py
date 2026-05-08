from app.features.evaluation import whisper_engine as stt
import sys

def test_silence():
    text, conf = stt.transcribe_audio("silence.wav")
    print(f"Text: '{text}'")
    print(f"Confidence: {conf}")

if __name__ == "__main__":
    test_silence()
