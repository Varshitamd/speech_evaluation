# Sakura Speak 🌸
### Advanced Japanese Pronunciation AI Evaluator

Sakura Speak is a premium speech evaluation tool designed to help Japanese language learners perfect their pronunciation. Using Deep Learning (OpenAI Whisper) and linguistic analysis, it compares student recordings against native teacher references to provide detailed feedback.

## ✨ Key Features
- **AI Transcription**: High-accuracy Japanese STT using Whisper.
- **Romaji Analysis**: Linguistic conversion and word-level matching.
- **Score Matrix**: Detailed feedback on **Accuracy**, **Fluency**, and **Pronunciation**.
- **Modern UI**: A premium, glassmorphism-inspired interface for a seamless experience.

## 🛠️ Tech Stack
- **Frontend**: Streamlit + Custom Glassmorphism CSS
- **STT**: OpenAI Whisper
- **Linguistics**: PyKakasi, SudachiPy
- **Backend**: Python 3.10+

## 🚀 Getting Started

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Run the Application
```bash
streamlit run app/streamlit_app.py
```

## 📂 Project Structure
- `app/`: Streamlit frontend and styling.
- `backend/`: Core logic for speech analysis, STT, and scoring.
- `data/`: Temporary storage for audio processing.

---
*Created with ❤️ for Japanese learners.*
