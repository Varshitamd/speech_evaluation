from faster_whisper import WhisperModel
import os

# You might want to choose model size based on available resources
# Examples: 'tiny', 'base', 'small', 'medium', 'large-v3'
model_size = "tiny"

# Run on GPU with FP16 if available, else on CPU
model = None

def get_model():
    global model
    if model is None:
        # device="cuda" if torch.cuda.is_available() else "cpu"
        # compute_type="int8" is best for CPU stability
        model = WhisperModel(model_size, device="cpu", compute_type="int8")
    return model

def transcribe_audio(audio_path: str):
    """
    Transcribe audio and return both the text and a confidence score.
    Consistent with the rest of the project's requirements.
    """
    if not os.path.exists(audio_path):
        return "[Audio file not found]", 0.0

    whisper_model = get_model()
    try:
        segments, info = whisper_model.transcribe(audio_path, language="ja", beam_size=5)
        
        # Convert to list to avoid generator exhaustion bugs 
        segment_list = list(segments)
        
        transcript = "".join([s.text for s in segment_list]).strip()
        
        # Calculate confidence using average log probabilities
        probs = [s.avg_logprob for s in segment_list]
        avg_logprob = sum(probs) / len(probs) if probs else -3.0
        
        # Scale to 0-1 range (approximate)
        confidence = min(1.0, max(0.0, (avg_logprob + 3) / 3)) 
        
        return transcript, confidence
    except Exception as e:
        print(f"Transcription Error: {e}")
        return f"[Transcription Failed: {str(e)}]", 0.0
