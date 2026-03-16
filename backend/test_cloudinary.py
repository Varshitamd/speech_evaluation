import cloudinary
import cloudinary.uploader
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

def test_cloudinary():
    print("Testing Cloudinary config...")
    print(f"Cloud Name: {os.getenv('CLOUDINARY_CLOUD_NAME')}")
    try:
        # Just a check, don't actually upload unless necessary
        # However, let's try a very small dummy file if we can
        print("Uploader check...")
        from cloudinary import uploader
        print(f"Uploader: {uploader}")
    except Exception as e:
        print(f"FAILED: {e}")

if __name__ == "__main__":
    test_cloudinary()
