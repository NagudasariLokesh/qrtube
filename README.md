# QR-Tube 🎬📱

> Generate premium QR codes for any YouTube URL — instantly. Download as SVG or share as PNG.

## Features

- ✅ YouTube URL validation (watch, shorts, live, youtu.be)
- ⚡ Instant SVG QR code generation (High Error Correction)
- 📥 Download as SVG vector
- 📤 Share as PNG via Web Share API (mobile) or download
- 🌙 Premium dark UI — responsive on all devices
- 🚀 Zero database, stateless, ready for Render

---

## Folder Structure

```
QR-Tube/
├── app.py                  # Flask backend
├── requirements.txt        # Python dependencies
├── Procfile                # Gunicorn start command
├── render.yaml             # Render deployment config
├── runtime.txt             # Python version
├── .gitignore
├── templates/
│   └── index.html          # Main HTML template
└── static/
    ├── css/
    │   └── style.css       # All styles
    └── js/
        └── main.js         # Frontend logic
```

---

## Local Development

### 1. Install dependencies

```bash
cd QR-Tube
pip install -r requirements.txt
```

### 2. Run locally

```bash
python app.py
```

Open: [http://localhost:5000](http://localhost:5000)

---

## Deploy to Render

### Option A — Using render.yaml (Recommended)

1. Push this repository to GitHub
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo
4. Render auto-detects `render.yaml` — click **Deploy**

### Option B — Manual Setup

| Setting        | Value                                                   |
|---------------|---------------------------------------------------------|
| Environment   | Python                                                  |
| Build Command | `pip install -r requirements.txt`                       |
| Start Command | `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2`     |
| Plan          | Free                                                    |

No environment variables needed.

---

## Supported YouTube URL Formats

| Format         | Example |
|---------------|---------|
| Standard watch | `https://youtube.com/watch?v=xxxxx` |
| Short URL      | `https://youtu.be/xxxxx` |
| Shorts         | `https://youtube.com/shorts/xxxxx` |
| Live           | `https://youtube.com/live/xxxxx` |
| Embed          | `https://youtube.com/embed/xxxxx` |
| Mobile         | `https://m.youtube.com/watch?v=xxxxx` |

---

## Tech Stack

- **Backend**: Python 3.11 + Flask 3.0
- **QR Generation**: `qrcode[pil]` + `lxml`
- **Server**: Gunicorn
- **Frontend**: Vanilla HTML / CSS / JavaScript
- **Fonts**: Syne + DM Mono + DM Sans (Google Fonts)

---

Made with ❤️ · No data stored · Free forever
