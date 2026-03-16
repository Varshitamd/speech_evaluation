import os
import uuid
import librosa
import soundfile as sf
import io
from ...core.config import settings

# Use the central UPLOADS_DIR from settings
SPEECH_DIR = os.path.join(settings.UPLOADS_DIR, "speech")
os.makedirs(SPEECH_DIR, exist_ok=True)


async def save_audio_file(upload_file) -> str:
    """
    Saves an UploadFile to the uploads/speech directory as a .wav file.
    """
    unique_id = uuid.uuid4().hex
    filename = f"{unique_id}.wav"
    dest_path = os.path.join(SPEECH_DIR, filename)

    contents = await upload_file.read()
    
    try:
        y, sr = librosa.load(io.BytesIO(contents), sr=None)
        sf.write(dest_path, y, sr, format='WAV')
    except Exception as e:
        print(f"Audio conversion failed: {e}. Falling back to raw save.")
        with open(dest_path, "wb") as f:
            f.write(contents)

    return f"/uploads/speech/{filename}"
