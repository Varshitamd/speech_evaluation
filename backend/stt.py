from faster_whisper import WhisperModel
import os

# Initialize model
model_size = "small"
# Run on GPU if available, else CPU
device = "cpu" # Default to cpu for stability in streamlit
model = WhisperModel(model_size, device=device, compute_type="int8")

def transcribe_audio(audio_path):
    """
    Transcribe audio using faster-whisper.
    """
    segments, info = model.transcribe(audio_path, beam_size=5, language="ja")
    
    text = "".join([segment.text for segment in segments]).strip()
    
    # Calculate average probability as a proxy for confidence
    probs = [segment.avg_logprob for segment in segments]
    avg_logprob = sum(probs) / len(probs) if probs else -1.0
    
    # Scale logprob to a 0-1 confidence score (rough approximation)
    confidence = min(1.0, max(0.0, (avg_logprob + 3) / 3)) 
    
    return text, confidence
