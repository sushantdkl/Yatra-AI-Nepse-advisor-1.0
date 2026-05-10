# Yatra — NEPSE AI Advisor, charting your journey

Yatra is an AI-assisted stock analysis and recommendation dashboard for Nepal&apos;s NEPSE market. It ingests market data,
runs technical and fundamental analysis, and surfaces real-time signals, institutional activity, and anomalies through
a modern web interface.

## Tech Stack

- Client: React 18, TypeScript, Vite, Tailwind CSS, Recharts, React Router, Socket.IO client, react-hot-toast
- Server: Node.js, Express, TypeScript, MongoDB, Mongoose, Socket.IO, node-cron
- Data Source: NEPSE API (https://nepseapi.surajrimal.dev) - Unofficial API for educational use

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- MongoDB running locally (e.g. `mongodb://localhost:27017`)
- Internet connection (to fetch live NEPSE data)

### Installation & Running

#### 1. Clone and setup

```bash
git clone <your-repo-url>
cd nepse-smart-advisor
```

#### 2. Setup server

```bash
cd server
npm install
cp .env.example .env
npm run seed
npm run dev
```

The API will start on `http://localhost:5001` by default.

#### 3. Setup client (new terminal)

```bash
cd client
npm install
npm run dev
```

The frontend typically runs on `http://localhost:5173`.

#### 4. Open browser

Visit:

```text
http://localhost:5173
```

## Default Test Account

- Email: `demo@nepse.local`
- Password: `demo123`

No authentication is currently required to use the application. All features are accessible immediately.

## Environment Variables

### Backend (.env)

```bash
# Server
PORT=5001
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/nepse-advisor

# CORS
CLIENT_URL=http://localhost:5173,http://localhost:5176,http://localhost:5178

# Market Hours (Nepal Time)
MARKET_OPEN_HOUR=11
MARKET_CLOSE_HOUR=15

# NEPSE API Configuration
NEPSE_REST_BASE_URL=https://nepseapi.surajrimal.dev
NEPSE_WS_URL=wss://nepseapiws.surajrimal.dev/
NEPSE_CACHE_TTL_SECONDS=30
NEPSE_POLL_INTERVAL_SECONDS=30

# Enable fallback mock data when live API is unavailable (default: false)
ENABLE_MOCK_NEPSE_DATA=false
```

## API Documentation

Base URL (development): `http://localhost:5001/api`

### Health & System

- `GET /api/health` – Server health check

### NEPSE Real-Time Data

All NEPSE endpoints call the official NEPSE API (https://nepseapi.surajrimal.dev) and cache results for 30 seconds:

- `GET /api/nepse/health` – NEPSE API health status
- `GET /api/nepse/summary` – Market summary (index, volume, value)
- `GET /api/nepse/live` – Live market data for all stocks
- `GET /api/nepse/price-volume` – Price and volume data
- `GET /api/nepse/top-gainers` – Top performing stocks
- `GET /api/nepse/top-losers` – Worst performing stocks
- `GET /api/nepse/companies` – List of all companies
- `GET /api/nepse/index` – NEPSE index details
- `GET /api/nepse/validate/:symbol` – Validate a stock symbol
- `GET /api/nepse/suggestions/:symbol` – Get symbol suggestions
- `GET /api/nepse/status` – API cache and health status

**Response Format:**
```json
{
  "success": true,
  "data": { ... },
  "source": "live|cached|fallback|unavailable",
  "timestamp": "2024-05-10T12:30:00.000Z"
}
```

### Local Stock Data

- `GET /api/stocks` – List stocks with technical/fundamental data
- `GET /api/stocks/:symbol` – Single stock with history
- `GET /api/stocks/:symbol/prices` – Price history
- `GET /api/stocks/:symbol/technicals` – Technical indicators
- `GET /api/stocks/:symbol/fundamentals` – Fundamental analysis
- `GET /api/stocks/market/overview` – Market overview

### Recommendations

- `GET /api/recommendations` – All buy/sell signals
- `GET /api/recommendations/top` – Top confidence recommendations
- `GET /api/recommendations/:symbol` – Signal for specific stock

### Watchlist

- `GET /api/watchlist` – User watchlist
- `POST /api/watchlist` – Add symbol
- `DELETE /api/watchlist/:symbol` – Remove symbol

### Sectors

- `GET /api/sectors` – All sectors
- `GET /api/sectors/:sector/stocks` – Stocks in sector

## Real-Time Updates

The application uses Socket.IO for real-time market updates:

### Client Listeners

- `nepse-live-update` – New NEPSE market data (polls every 30 seconds)
- `nepse-api-status` – API status change
- `priceUpdate` – Stock price updates
- `newRecommendation` – New analysis signals
- `marketStatus` – Market open/close status
- `institutionalAlert` – Institutional activity
- `anomalyAlert` – Unusual market activity

## Project Structure

```text
nepse-smart-advisor/
	README.md
	client/
		src/
			components/
				layout/        # Navbar, sidebar, layout shell
				dashboard/     # Dashboard widgets (overview, feeds, cards)
				charts/        # Recharts-based price/volume/indicator charts
				stocks/        # Stock-specific components
				ui/            # Reusable UI primitives (skeletons, badges, etc.)
			context/         # Market context providers (includes NEPSE status)
			hooks/           # Custom hooks (stocks, recommendations, socket)
			pages/           # Route pages (Home, Dashboard, Stocks, etc.)
			services/        # API clients (includes nepseAPI)
			utils/           # Formatters and indicator helpers
	server/
		src/
			models/         # Mongoose models (User, Stock, Watchlist, etc.)
			controllers/    # Express controllers (includes nepseController)
			routes/         # API routes (includes nepse.ts)
			services/       # Analysis engines and nepseService for live data
			data/           # Fallback mock data (mockNepseData.ts)
			scrapers/       # External data fetchers
			seeds/          # Seed scripts
			scheduler/      # Cron jobs
			socket/         # Socket.IO handlers (emits nepse-live-update events)
```

---

## Important Notes

### NEPSE API Disclaimer

This application uses an **unofficial NEPSE API** provided by https://nepseapi.surajrimal.dev for educational and non-commercial purposes only.

- **No Guarantee:** The API has no guaranteed uptime, accuracy, or data consistency
- **Educational Use:** Intended for learning and research only
- **Not for Trading:** Do not use for actual investment decisions without verification
- **Terms:** Comply with the API provider's terms of service

### Data Accuracy

- Real-time data is cached for 30 seconds to reduce API load
- Data may be delayed or stale during market outages
- Always verify critical data with official NEPSE sources

---

This project is intended for educational and research purposes only. It is **not** investment advice. Always perform
your own research and consider your risk tolerance before making any investment decisions.
