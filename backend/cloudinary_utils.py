import cloudinary
from cloudinary import uploader
import os
from dotenv import load_dotenv

load_dotenv()

# Configure Cloudinary
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
    secure=True
)

def upload_audio_to_cloudinary(file_path: str, public_id: str = None):
    """
    Uploads an audio file to Cloudinary and returns the secure URL.
    """
    try:
        response = uploader.upload(
            file_path,
            resource_type="video", # Cloudinary uses "video" for audio files
            public_id=public_id,
            folder="speech_evaluation/audio"
        )
        return response.get("secure_url")
    except Exception as e:
        print(f"Cloudinary Upload Error: {e}")
        return None
