import os
import sys
import requests
import pandas as pd
import streamlit as st

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(os.path.dirname(__file__)), "..")))

# ── Page config ──────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="Teacher Dashboard | Sakura Speak",
    page_icon="🎓",
    layout="wide",
    initial_sidebar_state="collapsed",
)

API_URL = os.environ.get("SAKURA_API_URL", "http://localhost:8000")

# ── CSS ───────────────────────────────────────────────────────────────────────
css_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "app", "style.css")
if os.path.exists(css_path):
    with open(css_path) as f:
        st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)


# ── Helpers ───────────────────────────────────────────────────────────────────
def load_results():
    try:
        r = requests.get(f"{API_URL}/api/results", timeout=5)
        r.raise_for_status()
        return r.json().get("submissions", [])
    except Exception:
        return []


def score_badge(score: float) -> str:
    if score >= 80:
        return f"<span style='color:#22c55e;font-weight:700;'>{score}%</span>"
    if score >= 60:
        return f"<span style='color:#f59e0b;font-weight:700;'>{score}%</span>"
    return f"<span style='color:#ef4444;font-weight:700;'>{score}%</span>"


# ── Hero ──────────────────────────────────────────────────────────────────────
st.markdown("""
<div class="hero-container">
    <h1 class="hero-title">🎓 Teacher Dashboard</h1>
    <p class="hero-subtitle">Review student speech evaluation results in real-time</p>
</div>
""", unsafe_allow_html=True)

# ── Refresh ───────────────────────────────────────────────────────────────────
col_refresh, col_filter, _ = st.columns([1, 2, 4])
with col_refresh:
    if st.button("🔄 Refresh", use_container_width=True):
        st.rerun()

submissions = load_results()

if not submissions:
    st.markdown("""
    <div class="glass-panel" style="text-align:center; padding: 4rem;">
        <p style="font-size:3rem;">📭</p>
        <p style="color:var(--text-secondary); font-size:1.1rem;">
            No submissions yet. Students will appear here after completing the evaluation.
        </p>
    </div>
    """, unsafe_allow_html=True)
    st.stop()

# ── Summary Stats ─────────────────────────────────────────────────────────────
df = pd.DataFrame(submissions)

total   = len(df)
avg_sc  = round(df["final_score"].mean(), 1)
top_sc  = round(df["final_score"].max(), 1)
low_sc  = round(df["final_score"].min(), 1)
pass_ct = int((df["final_score"] >= 60).sum())

st.markdown(f"""
<div class="result-grid" style="grid-template-columns: repeat(5, 1fr);">
    <div class="stat-card">
        <div class="stat-value" style="color:#818cf8;">{total}</div>
        <div class="stat-label">Total Submissions</div>
    </div>
    <div class="stat-card">
        <div class="stat-value" style="color:#22c55e;">{avg_sc}%</div>
        <div class="stat-label">Average Score</div>
    </div>
    <div class="stat-card">
        <div class="stat-value" style="color:#3b82f6;">{top_sc}%</div>
        <div class="stat-label">Highest Score</div>
    </div>
    <div class="stat-card">
        <div class="stat-value" style="color:#ef4444;">{low_sc}%</div>
        <div class="stat-label">Lowest Score</div>
    </div>
    <div class="stat-card">
        <div class="stat-value" style="color:#f59e0b;">{pass_ct}</div>
        <div class="stat-label">Passed (≥ 60%)</div>
    </div>
</div>
""", unsafe_allow_html=True)

# ── Filter ────────────────────────────────────────────────────────────────────
with col_filter:
    search = st.text_input("🔍 Search by name or ID", placeholder="Search…", label_visibility="collapsed")

if search:
    mask = (df["student_name"].str.contains(search, case=False, na=False) |
            df["student_id"].str.contains(search, case=False, na=False))
    df = df[mask]

# ── Results Table ─────────────────────────────────────────────────────────────
st.markdown("<div class='glass-panel'>", unsafe_allow_html=True)
st.markdown("<div class='section-header'>📋 Student Submissions</div>", unsafe_allow_html=True)

if df.empty:
    st.info("No results match your search.")
else:
    # Display columns
    display_cols = ["id", "student_name", "student_id", "phrase_japanese",
                    "word_accuracy", "fluency", "pronunciation", "final_score",
                    "transcription", "timestamp"]
    available = [c for c in display_cols if c in df.columns]
    display_df = df[available].copy()

    # Rename for readability
    display_df.rename(columns={
        "id":              "ID",
        "student_name":    "Name",
        "student_id":      "Student ID",
        "phrase_japanese": "Phrase",
        "word_accuracy":   "Word Acc %",
        "fluency":         "Fluency %",
        "pronunciation":   "Pronun %",
        "final_score":     "Final Score %",
        "transcription":   "Transcription",
        "timestamp":       "Submitted At",
    }, inplace=True)

    if "Final Score %" in display_df.columns:
        display_df = display_df.sort_values("Final Score %", ascending=False)

    st.dataframe(
        display_df,
        use_container_width=True,
        hide_index=True,
    )

st.markdown("</div>", unsafe_allow_html=True)

# ── Detail View ───────────────────────────────────────────────────────────────
st.markdown("<div class='glass-panel'>", unsafe_allow_html=True)
st.markdown("<div class='section-header'>🔍 Detailed View</div>", unsafe_allow_html=True)

ids = df["id"].tolist() if "id" in df.columns else []
if ids:
    selected_id = st.selectbox(
        "Select submission ID to inspect",
        options=ids,
        format_func=lambda x: f"#{x} — {df.loc[df['id']==x, 'student_name'].values[0]} ({df.loc[df['id']==x, 'final_score'].values[0]}%)",
        label_visibility="collapsed",
    )

    row = df[df["id"] == selected_id].iloc[0].to_dict()

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Word Accuracy", f"{row.get('word_accuracy', '-')}%")
    c2.metric("Fluency",       f"{row.get('fluency', '-')}%")
    c3.metric("Pronunciation", f"{row.get('pronunciation', '-')}%")
    c4.metric("Final Score",   f"{row.get('final_score', '-')}%")

    st.markdown("---")
    info_c1, info_c2 = st.columns(2)
    with info_c1:
        st.markdown(f"**Student Name:** {row.get('student_name','—')}")
        st.markdown(f"**Student ID:** `{row.get('student_id','—')}`")
        st.markdown(f"**Submitted At:** {row.get('timestamp','—')}")
    with info_c2:
        st.markdown(f"**Reference Phrase:** {row.get('phrase_japanese','—')}")
        st.markdown(f"**Transcribed:** {row.get('transcription','—')}")
        st.markdown(f"**Romaji (Student):** _{row.get('romaji_stu','—')}_")

    # Audio playback (if file still exists)
    audio_path = row.get("audio_path")
    if audio_path and os.path.exists(audio_path):
        st.markdown("**🔊 Student Recording:**")
        with open(audio_path, "rb") as af:
            st.audio(af.read(), format="audio/wav")
    else:
        st.caption("_Audio file not available for playback._")

st.markdown("</div>", unsafe_allow_html=True)
