import os
import boto3
from botocore.exceptions import NoCredentialsError, ClientError
from ...core.config import settings

# Initialize the S3 client using the credentials from settings
try:
    s3_client = boto3.client(
        "s3",
        region_name=settings.S3_REGION,
        aws_access_key_id=settings.S3_ACCESS_KEY,
        aws_secret_access_key=settings.S3_SECRET_KEY,
    )
except Exception as e:
    print(f"Error initializing S3 client: {e}")
    s3_client = None


def upload_audio_to_s3(file_path: str, object_name: str = None) -> str:
    """
    Upload a file to an S3 bucket and return its public URL.
    """
    if not s3_client:
        print("S3 client not initialized. Cannot upload.")
        return None

    if object_name is None:
        object_name = os.path.basename(file_path)

    # Ensure the object ends with .wav or appropriate format
    if not object_name.endswith('.wav'):
        object_name += '.wav'

    try:
        s3_client.upload_file(
            file_path,
            settings.S3_BUCKET,
            object_name,
            ExtraArgs={
                "ContentType": "audio/wav",
                "ACL": "public-read"
            }
        )
        
        if settings.S3_ENDPOINT and settings.S3_ENDPOINT.endswith("amazonaws.com"):
             file_url = f"{settings.S3_ENDPOINT}/{object_name}"
        else:
             file_url = f"https://{settings.S3_BUCKET}.s3.{settings.S3_REGION}.amazonaws.com/{object_name}"
            
        return file_url

    except FileNotFoundError:
        print(f"The file {file_path} was not found.")
        return None
    except NoCredentialsError:
        print("Credentials not available.")
        return None
    except ClientError as e:
        print(f"ClientError when uploading to S3: {e}")
        return None
    except Exception as e:
        print(f"Unexpected error uploading to S3: {e}")
        return None
