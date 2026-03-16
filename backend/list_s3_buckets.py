import boto3
import os
import sys

# Ensure backend root is in path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

from app.core.config import settings

def list_buckets():
    print(f"--- Listing Buckets for current credentials ---")
    s3 = boto3.client(
        "s3",
        region_name=settings.S3_REGION,
        aws_access_key_id=settings.S3_ACCESS_KEY,
        aws_secret_access_key=settings.S3_SECRET_KEY,
    )
    
    try:
        response = s3.list_buckets()
        print("Buckets found:")
        for bucket in response['Buckets']:
            print(f" - {bucket['Name']}")
    except Exception as e:
        print(f"[ERROR] Failed to list buckets: {e}")

if __name__ == "__main__":
    list_buckets()
