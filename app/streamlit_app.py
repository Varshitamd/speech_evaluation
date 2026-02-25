import sys
import os
import io
import requests
import streamlit as st

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.config import SUBMIT_ENDPOINT

# ── Page config ───────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="Speech Screening | Japanese Evaluation",
    page_icon="🎤",
    layout="centered",
    initial_sidebar_state="collapsed",
)

# ── Reference phrase shown to student ────────────────────────────────────────
# Change this to whatever phrase the student should read
JAPANESE_PHRASE = "はじめまして、よろしくお願いします。"
PHRASE_ROMAJI   = "Hajimemashite, yoroshiku onegaishimasu."
PHRASE_ENGLISH  = "Nice to meet you, I look forward to working with you."

# ═════════════════════════════════════════════════════════════════════════════
# UI
# ═════════════════════════════════════════════════════════════════════════════

st.title("🎤 Japanese Speech Evaluation")
st.caption("Screening Portal — Step 2 of 2")
st.divider()

# ── Student Details ───────────────────────────────────────────────────────────
st.subheader("Student Details")
col1, col2 = st.columns(2)
with col1:
    student_name = st.text_input("Full Name", placeholder="e.g. Priya Sharma")
with col2:
    student_id = st.text_input("Student ID", placeholder="e.g. STU2024001")

st.divider()

# ── Phrase to read ────────────────────────────────────────────────────────────
st.subheader("Read This Phrase")
st.markdown(f"### {JAPANESE_PHRASE}")
st.caption(f"*{PHRASE_ROMAJI}*")
st.caption(f'"{PHRASE_ENGLISH}"')

st.divider()

# ── Microphone Recorder ───────────────────────────────────────────────────────
st.subheader("Record Your Pronunciation")
st.caption("Click the microphone to start recording. Click again to stop.")

audio_value = st.audio_input("Record", label_visibility="collapsed")

# ── Submit ────────────────────────────────────────────────────────────────────
st.divider()

if st.button("🚀 Submit Recording", use_container_width=True,
             disabled=(audio_value is None)):
    # Validate fields
    if not student_name.strip():
        st.error("Please enter your full name.")
        st.stop()
    if not student_id.strip():
        st.error("Please enter your Student ID.")
        st.stop()

    with st.spinner("Submitting your recording…"):
        try:
            response = requests.post(
                SUBMIT_ENDPOINT,
                data={
                    "student_name":    student_name.strip(),
                    "student_id":      student_id.strip(),
                    "phrase_japanese": JAPANESE_PHRASE,
                },
                files={
                    "audio": ("recording.wav",
                              io.BytesIO(audio_value.getvalue()),
                              "audio/wav"),
                },
                timeout=30,
            )
            response.raise_for_status()
            st.success("✅ Recording submitted successfully! Your teacher will review the results.")

        except requests.exceptions.ConnectionError:
            st.error("❌ Could not reach the API. Please check your connection or contact support.")
        except requests.exceptions.HTTPError as e:
            st.error(f"❌ Server returned an error: {e.response.status_code} — {e.response.text}")
        except Exception as e:
            st.error(f"❌ Submission failed: {e}")

if audio_value is None:
    st.caption("⚠️ Record your audio before submitting.")
