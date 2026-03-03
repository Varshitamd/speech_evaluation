"""
utils/file_handler.py – Saves uploaded audio files to the uploads/ folder.
"""
import os
import uuid

UPLOADS_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "uploads",
)
os.makedirs(UPLOADS_DIR, exist_ok=True)


async def save_audio_file(upload_file) -> str:
    """
    Saves an UploadFile to the uploads/ directory with a unique filename.
    Returns the relative URL path: /uploads/<filename>
    """
    ext = os.path.splitext(upload_file.filename)[-1] if upload_file.filename else ".webm"
    if not ext:
        ext = ".webm"
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest_path = os.path.join(UPLOADS_DIR, unique_name)

    contents = await upload_file.read()
    with open(dest_path, "wb") as f:
        f.write(contents)

    return f"/uploads/{unique_name}"
