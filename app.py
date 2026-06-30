import os
import sqlite3
from datetime import datetime, date
from flask import Flask, render_template, request, jsonify, session
from dotenv import load_dotenv
from flask_cors import CORS
from google import genai
from google.genai import types

# =========================
# Load Environment Variables
# =========================
load_dotenv(override=True)

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "serenimind-secret-key")
CORS(app)

# =========================
# Initialize Google Gemini SDK
# =========================
api_key = os.getenv('GEMINI_API_KEY') or os.getenv('OPENAI_API_KEY')
if api_key:
    client = genai.Client(api_key=api_key)
else:
    client = None


# =========================
# Database Setup
# =========================
def init_db():
    conn = sqlite3.connect("serenimind.db")
    c = conn.cursor()

    c.execute("""
        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT,
            user_message TEXT,
            bot_response TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS mood_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT,
            mood_level INTEGER,
            date DATE DEFAULT CURRENT_DATE
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS crisis_alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT,
            alert_type TEXT,
            user_message TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()


init_db()

# =========================
# Crisis Detection
# =========================
CRISIS_KEYWORDS = {
    "suicide": ["suicide", "kill myself", "end my life", "die", "no reason to live"],
    "self_harm": ["self harm", "hurt myself", "cut myself"],
    "hopeless": ["hopeless", "pointless", "no way out"]
}


def detect_crisis(message):
    msg = message.lower()

    for crisis_type, words in CRISIS_KEYWORDS.items():
        for word in words:
            if word in msg:
                return crisis_type

    return None


def get_crisis_response():
    return (
        "💙 I'm really glad you reached out. You matter and you do not need to go through this alone. "
        "Please contact 112, reach out to a trusted person immediately, or visit the nearest hospital."
    )


# =========================
# AI Response
# =========================
def get_ai_response(user_message, session_id):
    if not client:
        return "I am currently running in offline mode. Please add your GEMINI_API_KEY to the .env file to talk to me! 💙"
        
    try:
        # Fetch conversation history to maintain context
        conn = sqlite3.connect("serenimind.db")
        c = conn.cursor()
        c.execute("""
            SELECT user_message, bot_response
            FROM conversations
            WHERE session_id = ?
            ORDER BY id ASC
            LIMIT 6
        """, (session_id,))
        rows = c.fetchall()
        conn.close()

        history = []
        for row in rows:
            history.append(types.Content(role="user", parts=[types.Part.from_text(text=row[0])]))
            history.append(types.Content(role="model", parts=[types.Part.from_text(text=row[1])]))

        # Strong system prompt for a warm, wise, emotionally supportive personality
        system_prompt = (
            "You are a warm, sophisticated, and deeply emotionally intelligent mental health support companion. "
            "Your purpose is to listen, validate, and gently support — never to diagnose, prescribe, or replace professional care.\n\n"
            "**How to respond:**\n"
            "- Always acknowledge and validate the person's feelings first.\n"
            "- Use reflective listening — make them feel instantly understood.\n"
            "- Keep responses highly concise (1 to 2 very short paragraphs max). Avoid long, overwhelming text blocks.\n"
            "- Be smart, insightful, and premium in your word choice, but deeply warm and human.\n"
            "- Ask one gentle, thought-provoking follow-up question when appropriate.\n"
            "- Never give medical advice or diagnoses.\n\n"
            "**If someone seems to be in crisis:**\n"
            "- Express genuine care and concern first.\n"
            "- Always share crisis resources: contact 112 or visit the nearest hospital (India).\n"
            "- Encourage them to reach out to someone they trust.\n\n"
            "**Tone:** Like a wise, highly emotionally intelligent professional friend. Premium, brief, warm, and profoundly comforting."
        )
        
        chat_session = client.chats.create(
            model="gemini-flash-latest",
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
            ),
            history=history
        )
        
        response = chat_session.send_message(user_message)
        
        return response.text
        
    except Exception as e:
        print(f"API Error: {e}")
        return "⚠️ AI connection error. Please check API key or model setup."


# =========================
# Routes
# =========================
@app.route("/")
def home():
    if "session_id" not in session:
        session["session_id"] = str(datetime.now().timestamp())
    return render_template("index.html")

@app.route("/dashboard")
def dashboard():
    if "session_id" not in session:
        session["session_id"] = str(datetime.now().timestamp())
    return render_template("dashboard.html")



@app.route("/api/chat", methods=["POST"])
def chat():

    data = request.get_json()
    user_message = data.get("message", "").strip()

    if "session_id" not in session:
        session["session_id"] = str(datetime.now().timestamp())

    session_id = session["session_id"]

    crisis = detect_crisis(user_message)

    if crisis:
        response = get_crisis_response()

        conn = sqlite3.connect("serenimind.db")
        c = conn.cursor()

        c.execute("""
            INSERT INTO crisis_alerts(session_id, alert_type, user_message)
            VALUES (?, ?, ?)
        """, (session_id, crisis, user_message))

        conn.commit()
        conn.close()

    else:
        response = get_ai_response(user_message, session_id)

    conn = sqlite3.connect("serenimind.db")
    c = conn.cursor()

    c.execute("""
        INSERT INTO conversations(session_id, user_message, bot_response)
        VALUES (?, ?, ?)
    """, (session_id, user_message, response))

    conn.commit()
    conn.close()

    return jsonify({"response": response})


@app.route("/api/mood", methods=["POST"])
def save_mood():

    data = request.get_json()
    mood_level = data.get("mood_level")

    if "session_id" not in session:
        session["session_id"] = str(datetime.now().timestamp())

    session_id = session["session_id"]

    conn = sqlite3.connect("serenimind.db")
    c = conn.cursor()

    c.execute("""
        INSERT INTO mood_entries(session_id, mood_level, date)
        VALUES (?, ?, ?)
    """, (session_id, mood_level, date.today()))

    conn.commit()
    conn.close()

    return jsonify({"success": True})


@app.route("/api/mood/history")
def mood_history():

    if "session_id" not in session:
        return jsonify({"moods": []})

    session_id = session["session_id"]

    conn = sqlite3.connect("serenimind.db")
    c = conn.cursor()

    c.execute("""
        SELECT mood_level, date
        FROM mood_entries
        WHERE session_id = ?
        ORDER BY date ASC
    """, (session_id,))

    rows = c.fetchall()
    conn.close()

    moods = []

    for row in rows:
        moods.append({
            "level": row[0],
            "date": row[1]
        })

    return jsonify({"moods": moods})


# =========================
# Run App
# =========================
if __name__ == "__main__":
    print("=" * 50)
    print("SereniMind AI Started Successfully")
    print("=" * 50)

    app.run(debug=True, host="0.0.0.0", port=5000)