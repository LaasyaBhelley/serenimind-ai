# SereniMind AI

SereniMind AI is a calming, safe, modern mental health support chatbot application. It helps users deal with stress, anxiety, burnout, loneliness, and pressure by acting as a warm, wise companion.

## Features
- **Warm Conversational AI**: Connecting via OpenAI's GPT models to provide mindful, non-robotic reflections.
- **Safety Precaution**: Automatically detects crisis phrases (hopeless, self harm, suicide, etc.) and redirects the user to relevant crisis lifelines.
- **Calming Aesthetics**: A premium UI utilizing Glassmorphism, smooth animations, and pastel gradients.
- **Wellbeing Dashboard**: A Chart.js-powered chart to track your historical mood submissions.
- **Mood Tracking**: One-click logging of daily emotions directly from the chat screen.
- **Mindfulness Exercises**: Built-in visual breathing exercises and daily motivational quotes.

## Tech Stack
- Frontend: HTML5, CSS3, Vanilla JavaScript, Chart.js
- Backend: Python Flask
- Database: SQLite
- AI: OpenAI Python SDK

## Setup & Running Locally

This project is beginner friendly! Follow these steps to get your own SereniMind bot running.

### Prerequisites
- Python 3.8+ installed on your computer.
- An OpenAI account and API key.

### 1. Configure the Environment
1. Clone or download this directory.
2. In the folder, rename `.env.example` to `.env`.
3. Open `.env` in a text editor and add your specific OpenAI API key:
```env
OPENAI_API_KEY=sk-your-special-api-key-here
```

### 2. Install Dependencies
Open a command prompt or terminal in the project directory and run:
```bash
pip install -r requirements.txt
```

### 3. Run the App
Start the Flask server by running:
```bash
python app.py
```

### 4. Visit the Application
Open a web browser and navigate to: http://localhost:5000

## Disclaimer
Note: SereniMind AI is an empathetic conversational tool. It should **never** be used as a replacement for emergency services, crisis centers, or professional medical diagnosis/therapy.
