# Social Perception Dashboard Suite

A unified social media perception analytics dashboard built for political communication teams.

## Projects

### Project 1 — PolitiPulse (Indian Politician)
**Path:** `/project`

Single-page dashboard showing how a politician's posts are received across **X, Facebook & Instagram**.

**Features:**
- 📊 KPI Cards — Total Reach, Likes, Comments, Shares, Sentiment Score
- 💬 Sentiment Breakdown (Positive / Negative / Neutral) + Doughnut Chart
- 🧩 Topic Clusters — AI-extracted topics from comments
- 🎭 Emotion Analysis — Joy, Anger, Hope, Frustration, etc.
- ⚠️ Damage Signals — Top negative topics hurting perception
- 📍 Geographic Spread — Comment locations mapped
- 📈 Engagement Timeline — Chart.js line chart
- 💬 Live Comment Feed with sentiment, emotion & location badges
- ⏱ Filters: 1D / 1W / 2W / 1M · Platform · Sentiment

**Stack:** Pure HTML + CSS + Vanilla JS + Chart.js · Dummy JSON Data

---

### Project 2 — PolitiLens (UK/US Politician)
**Path:** `/project2`

Classic UK/US-styled **Sentiment & Topic Intelligence Dashboard** covering FR4/FR5/FR6 requirements.

**Features:**
- 🔢 FR5 — Perception Index (0–100) with ring chart + confidence score
- 🏷️ FR4 — Language detection, sentiment score [-1..+1], toxicity flags, topic clusters, keyphrase extraction
- ⚠️ FR6 — Root Cause Damage Module: top negative topics ranked by `count × intensity`, damaging quotes, top amplifier accounts, damage timeline chart
- 👤 Complete Politician Profile (Name, Phone, Email, Constituency, Office, Social handles)
- 🏢 Complete Party Profile (Name, Industry, Address, Website, Founded)
- 💬 Live Comment Intelligence Feed with language, emotion, toxicity & score badges
- ⏱ Filters: 24h / 7D / 14D / 30D · Platform · Toxicity toggle

**Stack:** Pure HTML + CSS + Vanilla JS + Chart.js · `app.js` analytics engine · Dummy JSON Data

---

## Running Locally

```bash
# Project 1 (port 5050)
cd project
python -m http.server 5050

# Project 2 (port 5051)
cd project2
python -m http.server 5051
```

Then open:
- Project 1: http://localhost:5050
- Project 2: http://localhost:5051

## Tech Stack
- **Frontend:** HTML5, CSS3 (CSS Variables, Grid, Flexbox), Vanilla JavaScript (ES6+)
- **Charts:** Chart.js 4.4
- **Fonts:** Google Fonts (Inter, Playfair Display)
- **Data:** Dummy JSON (no backend required)
- **Design:** Premium dark/classic UK-US themed dashboards

## Notes
- Demo mode — uses dummy data only
- No login or registration required
- No external API integrations
- Suitable for UX demo and presentation purposes
