from faster_whisper import WhisperModel
import os

# You might want to choose model size based on available resources
# Examples: 'tiny', 'base', 'small', 'medium', 'large-v3'
model_size = "base"

# Run on GPU with FP16 if available, else on CPU
model = None

def get_model():
    global model
    if model is None:
        # device="cuda" if torch.cuda.is_available() else "cpu"
        # Since I cannot check torch easily without some extra overhead, 
        # let's try CPU first or rely on the user having requirements ready.
        model = WhisperModel(model_size, device="cpu", compute_type="int8")
    return model

def transcribe_audio(audio_path: str):
    whisper_model = get_model()
    # Transcribe Japanese audio
    segments, info = whisper_model.transcribe(audio_path, language="ja", beam_size=5)
    
    transcript = ""
    for segment in segments:
        transcript += segment.text
        
    return transcript.strip()
