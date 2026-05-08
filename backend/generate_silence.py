import wave
import struct

def generate_silent_wav(filename, duration_seconds, sample_rate=16000):
    num_samples = duration_seconds * sample_rate
    with wave.open(filename, 'w') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        # write zeros
        for _ in range(num_samples):
            wav_file.writeframes(struct.pack('h', 0))

generate_silent_wav("silence.wav", 5)
print("silence.wav generated")
