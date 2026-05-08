import librosa
import numpy as np
import sys

def test_rms(audio_file):
    try:
        y, sr = librosa.load(audio_file, sr=None)
        rms = librosa.feature.rms(y=y)
        mean_rms = float(np.mean(rms))
        max_rms = float(np.max(rms))
        print(f"File: {audio_file}")
        print(f"Mean RMS: {mean_rms}")
        print(f"Max RMS: {max_rms}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        test_rms(sys.argv[1])
    else:
        test_rms("silence.wav")
