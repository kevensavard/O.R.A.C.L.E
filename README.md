# O.R.A.C.L.E
**Operational Real-time Analysis and Conflict Likelihood Engine**

A live AI-powered geopolitical intelligence dashboard. Ingests global news in real time, generates probabilistic predictions across conflict, economics, finance, climate, and crypto — and surfaces them on an interactive 3-D Earth.

![Dashboard](screenshots/oracle.png)

![Prediction Modal](screenshots/oracle2.png)

---

## Features

- **Live 3-D globe** — real NASA Earth imagery (globe.gl), clickable region hotspots, confidence-colored point markers, flash rings on breaking events
- **Ranked prediction feed** — dominant top card + 2-col grid, confidence tiers, timeframe badges, animated filter transitions
- **Prediction modal** — AI justification, source citations, risk profile, confidence history chart
- **Real-time event feed** — news ingested every 5 min, breaking-alert highlights, category filters
- **Multi-source ingestion** — TheNewsAPI, Currents, RSS (Reuters, BBC, AP, Al Jazeera), ACLED armed-conflict events, FRED economic data
- **AI analysis** — GPT-4o scores each event against all active predictions, confidence delta capped in code (not just prompts)
- **Semantic deduplication** — Pinecone vector store prevents near-duplicate predictions
- **Location + timeframe filters** — globe dims to selected region, animated card transitions

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla JS, globe.gl (Three.js), Socket.IO client, IBM Plex Mono |
| Backend | Node.js 18+, Express, Socket.IO |
| Database | Supabase (PostgreSQL) |
| Vector DB | Pinecone |
| AI | OpenAI GPT-4o |
| News | TheNewsAPI, Currents API, RSS feeds |
| Conflict data | ACLED API |
| Economic data | FRED API |

---

## Setup

### Prerequisites

- Node.js 18+
- Supabase project
- Pinecone index (dimension: 1536, metric: cosine)
- API keys listed below (all free tiers available)

### 1. Clone & install

```bash
git clone https://github.com/kevensavard/O.R.A.C.L.E.git
cd O.R.A.C.L.E
npm install
```

### 2. Environment

```bash
cp .env.example .env
# Fill in every key in .env
```

| Key | Source |
|-----|--------|
| `OPENAI_API_KEY` | platform.openai.com |
| `SUPABASE_URL` | Supabase project settings |
| `SUPABASE_ANON_KEY` | Supabase project settings |
| `PINECONE_API_KEY` | app.pinecone.io |
| `THENEWSAPI_KEY` | thenewsapi.com |
| `CURRENTS_API_KEY` | currentsapi.services |
| `ACLED_API_KEY` + `ACLED_EMAIL` | acleddata.com (free registration) |
| `FRED_API_KEY` | fred.stlouisfed.org |

### 3. Supabase — run schema + seed

Open the Supabase SQL Editor and run **`scripts/seed-expanded-predictions.sql`**.

This creates all tables and seeds the initial prediction set (geopolitical, economic, finance, crypto, climate).

### 4. Pinecone index

Create an index named **`oracle-predictions`**:
- Dimensions: **1536**
- Metric: **cosine**

### 5. Run

```bash
npm run dev    # development (auto-restart)
npm start      # production
```

Open `http://localhost:3001`

---

## Project Structure

```
├── backend/
│   ├── index.js          # Express + Socket.IO server
│   ├── scheduler.js      # Cron jobs (ingestion every 5 min)
│   ├── db/
│   │   └── supabase.js   # All DB queries
│   ├── ingestion/        # News, ACLED, FRED, RSS fetchers
│   └── processing/
│       ├── predictor.js  # GPT-4o confidence scoring
│       └── historian.js  # ACLED historical cross-reference
├── frontend/
│   ├── index.html
│   ├── styles/main.css   # Terminal Authority design system
│   └── js/
│       ├── app.js                     # Init, filter logic, WS callbacks
│       ├── globe.js                   # globe.gl wrapper + hotspot API
│       ├── websocket.js               # Socket.IO client
│       └── components/
│           ├── predictionCard.js      # Card rendering + modal trigger
│           ├── predictionModal.js     # Full prediction detail modal
│           ├── eventFeed.js           # Scrolling event feed
│           └── statsBar.js            # Footer accuracy stats
└── scripts/
    └── seed-expanded-predictions.sql  # Schema + seed data
```

---

## Prediction Coverage

| Domain | Examples |
|--------|---------|
| Geopolitical | Taiwan strait escalation, Russia-NATO confrontation, Iran nuclear deal |
| Economic | Fed rate cuts, US recession, oil price collapse |
| Finance | S&P 7000, gold $4k ATH, commercial real estate collapse |
| Crypto | BTC $200k cycle peak, ETH ETF $50B AUM, stablecoin de-peg |
| Climate | Atlantic hurricane season, Arctic sea ice minimum |

---

## ACLED Attribution

Uses data from the Armed Conflict Location & Event Data Project (ACLED).
Citation: Raleigh, C., A. Linke, H. Hegre and J. Karlsen. 2010. "Introducing ACLED-Armed Conflict Location and Event Data." *Journal of Peace Research* 47(5) 651-660. See https://acleddata.com/terms-of-use.

---

## License

MIT
