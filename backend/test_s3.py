import os
import sys

# Ensure backend root is in path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

from app.features.audio.upload_service import upload_audio_to_s3, s3_client
from app.core.config import settings

def test_s3_connection():
    print("--- S3 Connection Test ---")
    print(f"Bucket: {settings.S3_BUCKET}")
    print(f"Region: {settings.S3_REGION}")
    
    if not s3_client:
        print("[FAIL] S3 Client failed to initialize. Check your .env credentials.")
        return

    # 1. Create a dummy file
    dummy_file = "s3_test_dummy.wav"
    with open(dummy_file, "w") as f:
        f.write("test audio content")

    print(f"Testing upload of {dummy_file}...")
    
    # 2. Try upload
    try:
        url = upload_audio_to_s3(dummy_file, object_name="test/s3_test_v1.wav")
        if url:
            print(f"[SUCCESS] Upload successful!")
            print(f"Public URL: {url}")
        else:
            print("[FAIL] Upload failed (returned None). Check bucket permissions and ACL settings (e.g. public-read).")
    except Exception as e:
        print(f"[ERROR] An error occurred: {e}")
    finally:
        # Cleanup dummy file
        if os.path.exists(dummy_file):
            os.remove(dummy_file)

if __name__ == "__main__":
    test_s3_connection()
