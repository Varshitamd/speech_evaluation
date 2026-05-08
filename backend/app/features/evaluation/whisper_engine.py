import os
from faster_whisper import WhisperModel

# Initialize model (Singleton pattern)
model_size = "small"
device = "cpu" 
model = None

def get_model():
    global model
    if model is None:
        model = WhisperModel(model_size, device=device, compute_type="int8")
    return model

def transcribe_audio(audio_path):
    """
    Transcribe audio and return both the text and a confidence score.
    """
    if not os.path.exists(audio_path):
        return "[Audio file not found]", 0.0

    whisper_model = get_model()
    try:
        segments, info = whisper_model.transcribe(
            audio_path, 
            language="ja", 
            beam_size=5,
            vad_filter=True,
            vad_parameters=dict(min_silence_duration_ms=500)
        )
        
        # Convert to list to avoid generator exhaustion!
        segment_list = list(segments)
        
        text = "".join([s.text for s in segment_list]).strip()
        
        # Calculate confidence using average log probabilities
        probs = [s.avg_logprob for s in segment_list]
        avg_logprob = sum(probs) / len(probs) if probs else -3.0
        
        # Scale to 0-1 range
        confidence = min(1.0, max(0.0, (avg_logprob + 3) / 3)) 
        
        return text, confidence
    except Exception as e:
        print(f"Transcription Error (Whisper Engine): {e}")
        return f"[Transcription Failed: {str(e)}]", 0.0
