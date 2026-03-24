import os
import sys

# Ensure parent directory is in path for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from whisper_model import transcribe_audio

# This file is now a wrapper around whisper_model.py to ensure consistency
# across the project.
