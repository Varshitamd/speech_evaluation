import boto3
import os
import sys

# Ensure backend root is in path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

from app.core.config import settings

def create_bucket():
    print(f"--- Attempting to create bucket: {settings.S3_BUCKET} ---")
    s3 = boto3.client(
        "s3",
        region_name=settings.S3_REGION,
        aws_access_key_id=settings.S3_ACCESS_KEY,
        aws_secret_access_key=settings.S3_SECRET_KEY,
    )
    
    try:
        # For ap-south-1 (Mumbai), we need to specify location constraint
        location = {'LocationConstraint': settings.S3_REGION}
        s3.create_bucket(
            Bucket=settings.S3_BUCKET,
            CreateBucketConfiguration=location
        )
        print(f"[SUCCESS] Bucket '{settings.S3_BUCKET}' created successfully.")
    except Exception as e:
        print(f"[ERROR] Failed to create bucket: {e}")

if __name__ == "__main__":
    create_bucket()
