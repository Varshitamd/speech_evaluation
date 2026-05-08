from app.features.evaluation import whisper_engine as stt

def test_vad():
    whisper_model = stt.get_model()
    # transcribe with VAD
    segments, info = whisper_model.transcribe(
        "silence.wav", 
        language="ja", 
        beam_size=5, 
        vad_filter=True
    )
    segment_list = list(segments)
    text = "".join([s.text for s in segment_list]).strip()
    print(f"VAD Test Text: '{text}'")

if __name__ == "__main__":
    test_vad()
