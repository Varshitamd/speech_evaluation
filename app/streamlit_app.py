import sys
import os
import io
import requests
import streamlit as st

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.config import SUBMIT_ENDPOINT, API_BASE_URL

# ── Page config ───────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="Speech Screening | Japanese Evaluation",
    page_icon="🎤",
    layout="centered",
    initial_sidebar_state="collapsed",
)

# ── CSS ───────────────────────────────────────────────────────────────────────
css_path = os.path.join(os.path.dirname(__file__), "style.css")
if os.path.exists(css_path):
    with open(css_path) as f:
        st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

# ── Fetch phrases ─────────────────────────────────────────────────────────────
@st.cache_data(ttl=60)
def get_phrases():
    try:
        res = requests.get(f"{API_BASE_URL}/api/phrases", timeout=5)
        res.raise_for_status()
        return res.json().get("phrases", [])
    except Exception as e:
        return [
            {"id": 1, "japanese": "はじめまして", "romaji": "hajimemashite", "english": "Nice to meet you.", "difficulty": "Beginner"}
        ]

phrases = get_phrases()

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
st.subheader("Select a Phrase to Read")

phrase_options = {p["id"]: f"{p['difficulty']} - {p['japanese']}" for p in phrases}
selected_id = st.selectbox("Choose phrase", options=list(phrase_options.keys()), format_func=lambda x: phrase_options[x], label_visibility="collapsed")

selected_phrase = next((p for p in phrases if p["id"] == selected_id), phrases[0])

st.markdown(f"### {selected_phrase.get('japanese', '')}")
st.caption(f"*{selected_phrase.get('romaji', '')}*")
st.caption(f'"{selected_phrase.get('english', '')}"')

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
                    "phrase_id":       str(selected_id),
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
