"""
utils/file_handler.py – Saves uploaded audio files to the uploads/ folder.
"""
import os
import uuid
import librosa
import soundfile as sf
import io

SPEECH_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "speech",
)
os.makedirs(SPEECH_DIR, exist_ok=True)


async def save_audio_file(upload_file) -> str:
    """
    Saves an UploadFile to the uploads/ directory as a .wav file.
    Converts to WAV using librosa/soundfile for consistency.
    Returns the relative URL path: /speech/<filename>.wav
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

    return f"/speech/{filename}"
