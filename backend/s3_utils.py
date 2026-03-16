import os
import boto3
from botocore.exceptions import NoCredentialsError, ClientError
from dotenv import load_dotenv

load_dotenv()

S3_ENDPOINT = os.getenv("S3_ENDPOINT")
S3_BUCKET = os.getenv("S3_BUCKET")
S3_ACCESS_KEY = os.getenv("S3_ACCESS_KEY")
S3_SECRET_KEY = os.getenv("S3_SECRET_KEY")
S3_REGION = os.getenv("S3_REGION")

# Initialize the S3 client using the credentials from .env
try:
    s3_client = boto3.client(
        "s3",
        region_name=S3_REGION,
        aws_access_key_id=S3_ACCESS_KEY,
        aws_secret_access_key=S3_SECRET_KEY,
    )
except Exception as e:
    print(f"Error initializing S3 client: {e}")
    s3_client = None


def upload_audio_to_s3(file_path: str, object_name: str = None) -> str:
    """
    Upload a file to an S3 bucket and return its public URL.
    
    :param file_path: File to upload
    :param object_name: S3 object name. If not specified then file_name is used
    :return: URL of the uploaded file if successful, else None
    """
    if not s3_client:
        print("S3 client not initialized. Cannot upload.")
        return None

    if object_name is None:
        object_name = os.path.basename(file_path)

    # Ensure the object ends with .wav or appropriate format you are using
    if not object_name.endswith('.wav'):
        object_name += '.wav'

    try:
        # Uploading the file
        s3_client.upload_file(
            file_path,
            S3_BUCKET,
            object_name,
            ExtraArgs={
                "ContentType": "audio/wav",  # or dynamically set based on extension
                "ACL": "public-read"  # Make object publicly accessible (if bucket allows)
            }
        )
        
        # Format the public URL. Since they gave S3_ENDPOINT, we should use it if it's the base URL
        # S3_ENDPOINT given in .env is "https://navishr.s3.ap-south-1.amazonaws.com"
        # Since this already includes the bucket in some setups (like "navishr.s3..."), we can construct the URL directly:
        # Example S3 URL: https://navishr.s3.ap-south-1.amazonaws.com/object_name
        
        if S3_ENDPOINT and S3_ENDPOINT.endswith("amazonaws.com"):
             file_url = f"{S3_ENDPOINT}/{object_name}"
        else:
             file_url = f"https://{S3_BUCKET}.s3.{S3_REGION}.amazonaws.com/{object_name}"
            
        return file_url

    except FileNotFoundError:
        print(f"The file {file_path} was not found.")
        return None
    except NoCredentialsError:
        print("Credentials not available.")
        return None
    except ClientError as e:
        print(f"ClientError when uploading to S3: {e}")
        # Even if ACL "public-read" fails (due to bucket settings), the file might still upload.
        # But let's assume if it fails, we return None.
        return None
    except Exception as e:
        print(f"Unexpected error uploading to S3: {e}")
        return None
