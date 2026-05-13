# Yatra - NEPSE AI Advisor, Charting Your Journey

Yatra is an educational NEPSE market app.

- Yatra V1: AI NEPSE advisor with dashboard, recommendations, watchlist, sectors, technical/fundamental analysis, and Socket.IO market updates.
- Yatra V2: Yatra V1 plus a virtual NPR trading simulator with buy/sell orders, portfolio tracking, holdings, trade history, competitions, and leaderboard ranking.

Yatra V2 keeps the existing `client/` and `server/` architecture. It does not copy the NEPSE Rocket app folder; it adapts the useful simulator ideas into Yatra's own models, services, controllers, routes, pages, and components.

## Data Reliability

Every market endpoint is source-labeled so fallback data is never presented as live data.

Data flow:

1. Scrape the public MeroLagani live market page from the Yatra backend: `https://merolagani.com/latestmarket.aspx`.
2. Use Nepsetty only on demand for selected stock details and buy/sell price verification.
3. Use NepseAlpha/Chukul only as optional backend enrichment scrapers; failures are non-fatal.
4. If MeroLagani fails for whole-market data, try YONEPSE static JSON fallback.
5. If network providers fail, use the cached MongoDB `MarketSnapshot`.
6. If the cache is empty, use local development fallback data.
7. Return `source` on every response: `live`, `cached`, `fallback`, or `unavailable`.
8. Trading price labels may also use `practice` when a portfolio calculation must use an educational placeholder.

Only MeroLagani whole-market rows and Nepsetty on-demand verification can be labeled `live`. YONEPSE and local development data are labeled `fallback`, and MongoDB snapshots are labeled `cached`, so fallback data is never shown as live market data.

The React client only calls Yatra backend routes such as `/api/nepse/live`, `/api/stocks`, and `/api/stocks/:symbol/prices`. Provider URLs and API mapping are kept inside the server-side market data providers.

Example response:

```json
{
  "success": true,
  "data": [],
  "source": "cached",
  "provider": "mongo_cache",
  "isLive": false,
  "lastUpdated": "2026-05-11T00:00:00.000Z",
  "timestamp": "2026-05-11T00:00:00.000Z",
  "kathmanduTime": "May 11, 2026, 12:00:00 AM",
  "message": "Loaded market data from MongoDB cache"
}
```

MeroLagani HTML parsing is isolated in `server/src/services/marketData/MeroLaganiLiveProvider.ts`. If its public table markup changes, adapt that provider only.

## Virtual Trading

The simulator uses virtual NPR only.

- Default virtual balance: Rs. 1,000,000
- Buy/sell stocks through `/api/trades`
- Symbol validation uses Yatra's market data service
- Trade price uses latest market price from live, cached, fallback, or practice source
- Buying is blocked when balance is insufficient
- Selling is blocked when shares owned are insufficient
- Holdings track quantity, average buy price, realized P/L, and unrealized P/L

## Portfolio

The portfolio API calculates:

- cash balance
- holdings value
- total portfolio value
- realized profit/loss
- unrealized profit/loss
- total return percentage
- per-holding price source

## Competitions And Leaderboard

Competitions are virtual trading leagues. Users can create competitions, join them, and compare virtual portfolio returns on the leaderboard.

Ranking is based on portfolio return percentage, not real money.

## AI Insights

Yatra keeps the recommendation engine and adds clearer educational explanations:

- confidence score
- risk score
- technical and fundamental score context
- educational disclaimer
- dashboard AI market summary

## Tech Stack

- Client: React 18, TypeScript, Vite, Tailwind CSS, Recharts, React Router, Socket.IO client, react-hot-toast
- Server: Node.js, Express, TypeScript, MongoDB, Mongoose, Socket.IO, node-cron
- Market data: backend-only MeroLagani live-page scrape first, Nepsetty on-demand stock verification, optional NepseAlpha/Chukul enrichment, YONEPSE JSON fallback, MongoDB snapshot cache, and local fallback development data

## Environment Variables

Server `.env`:

```bash
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/nepse-advisor
CLIENT_URL=http://localhost:5173,http://localhost:5176,http://localhost:5178

MARKET_DATA_PROVIDER=merolagani
MEROLAGANI_LIVE_URL=https://merolagani.com/latestmarket.aspx
NEPSETTY_API_BASE_URL=https://nepsetty.kokomo.workers.dev
YONEPSE_BASE_URL=https://shubhamnpk.github.io/yonepse/data
ENABLE_MARKET_FALLBACK=true
ENABLE_SCRAPER_PROVIDERS=true
MARKET_CACHE_TTL_SECONDS=30
MARKET_POLL_INTERVAL_SECONDS=30
MARKET_TIMEZONE=Asia/Kathmandu

STARTING_BALANCE_NPR=1000000
DEFAULT_TRADER_USER_ID=demo-trader
DEFAULT_TRADER_DISPLAY_NAME=Yatra Demo Trader
```

Client `.env`:

```bash
VITE_API_URL=http://localhost:5001/api
VITE_SOCKET_URL=http://localhost:5001
```

## How To Run

Install and run the server:

```bash
cd server
npm install
npm run dev
```

Yatra backend fetches the MeroLagani live market page directly:

```bash
MEROLAGANI_LIVE_URL=https://merolagani.com/latestmarket.aspx
```

Optional seed:

```bash
cd server
npm run seed
```

Install and run the client in another terminal:

```bash
cd client
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

## API Routes

Existing routes are preserved:

- `GET /api/health`
- `GET /api/stocks`
- `GET /api/stocks/market/overview`
- `GET /api/stocks/:symbol`
- `GET /api/stocks/:symbol/prices`
- `GET /api/stocks/:symbol/technicals`
- `GET /api/stocks/:symbol/fundamentals`
- `GET /api/recommendations`
- `GET /api/recommendations/top`
- `GET /api/recommendations/:symbol`
- `GET /api/sectors`
- `GET /api/watchlist`
- `POST /api/watchlist`
- `DELETE /api/watchlist/:symbol`
- `GET /api/nepse/health`
- `GET /api/nepse/summary`
- `GET /api/nepse/live`
- `GET /api/nepse/price-volume`
- `GET /api/nepse/top-gainers`
- `GET /api/nepse/top-losers`
- `GET /api/nepse/companies`
- `GET /api/nepse/index`
- `GET /api/nepse/validate/:symbol`
- `GET /api/nepse/suggestions/:symbol`
- `GET /api/nepse/status`

Yatra V2 routes:

- `POST /api/trades/buy`
- `POST /api/trades/sell`
- `GET /api/trades/history`
- `GET /api/portfolio`
- `GET /api/portfolio/performance`
- `GET /api/leaderboard`
- `GET /api/competitions`
- `POST /api/competitions`
- `POST /api/competitions/:id/join`

## Real-Time Updates

Socket.IO events:

- `nepse-live-update`
- `nepse-api-status`
- `priceUpdate`
- `portfolio-update`
- `leaderboard-update`
- `marketStatus`
- `newRecommendation`
- `institutionalAlert`
- `anomalyAlert`

The server polls market data using `MARKET_POLL_INTERVAL_SECONDS` and includes `MARKET_TIMEZONE` last-updated time in source-aware payloads.

## Project Structure

```text
nepse-smart-advisor/
  client/
    src/
      components/
        dashboard/
        layout/
        stocks/
        trading/
        ui/
      context/
      hooks/
      pages/
      services/
      utils/
  server/
    src/
      controllers/
      data/
      dtos/
      models/
      repositories/
      routes/
      scheduler/
      services/
      socket/
```

## Disclaimer

Yatra is for education and research only. It is not investment advice. MeroLagani scraping, Nepsetty, optional enrichment scrapers, and YONEPSE are unofficial/free data sources for educational testing. Licensed NEPSE market data should replace these providers before production use. The virtual trading simulator uses practice money only. Always verify market data with official NEPSE sources before making real financial decisions.
