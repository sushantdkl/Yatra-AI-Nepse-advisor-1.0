# NEPSE Smart Advisor - Architecture Implementation & Setup Guide

## ✅ Architecture Implemented

The project now follows a **clean layered architecture** as shown in your diagram:

```
┌─────────────────┐
│   Entry Point   │ (app.ts)
└────────┬────────┘
         ↓
┌─────────────────┐
│  API Endpoints  │ (routes/)
└────────┬────────┘
         ↓
┌──────────────────────────┐
│ Request/Response Handler │ (controllers/)
└────────┬─────────────────┘
         ↓
┌──────────────────────────┐
│  Data Transfer Objects   │ (dtos/) ← NEW LAYER
└────────┬─────────────────┘
         ↓
┌──────────────────────────┐
│  Repository (Data Access)│ (repositories/) ← NEW LAYER
└────────┬─────────────────┘
         ↓
┌──────────────────────────┐
│  Business Logic Services │ (services/)
└────────┬─────────────────┘
         ↓
┌──────────────────────────┐
│  Data Models / Schemas   │ (models/)
└────────┬─────────────────┘
         ↓
┌──────────────────────────┐
│   Database (MongoDB)     │
└──────────────────────────┘
```

## 🔧 What Changed

### Server-Side Changes

**1. Removed Authentication**
- ❌ Deleted `/src/routes/auth.ts`
- ❌ Deleted auth middleware usage from watchlist routes
- ✅ Updated watchlist controller to use default user ID

**2. Created DTOs Layer** (`/src/dtos/`)
- `commonDTO.ts` - Generic response/pagination DTOs
- `stockDTO.ts` - Stock, Price, Technical, Fundamental DTOs
- `recommendationDTO.ts` - Recommendation signal DTOs
- `watchlistDTO.ts` - Watchlist operation DTOs
- `sectorDTO.ts` - Sector data DTOs
- `index.ts` - Central export file

**3. Created Repository Layer** (`/src/repositories/`)
- `BaseRepository.ts` - Abstract CRUD base class (find, create, update, delete, paginate, etc.)
- `StockRepository.ts` - Stock operations (search, filter by sector, market cap)
- `StockPriceRepository.ts` - Price history, OHLC, volume statistics
- `WatchlistRepository.ts` - User watchlist management
- `RecommendationRepository.ts` - Recommendation queries and filtering
- `index.ts` - Singleton instances for easy access

### Client-Side Changes

**1. Simplified Authentication**
- Default user logged in automatically (no login screen needed)
- Removed `/pages/auth/Login.tsx` and `/pages/auth/Register.tsx` from routes
- Updated `AuthContext.tsx` to provide demo user credentials

**2. Updated Navigation**
- All routes accessible without authentication
- Removed login/logout buttons from navbar
- Added user greeting in navbar

**3. Simplified Protection**
- `ProtectedRoute.tsx` now just renders children (no auth checks)

## 🚀 How to Run

### Prerequisites
- Node.js (v16+)
- MongoDB (local or Atlas connection string)
- npm or yarn

### Step 1: Setup Environment Variables

Create `.env` file in the `server/` directory:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/nepse-smart-advisor
# or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/nepse-smart-advisor

# Server
PORT=5001
NODE_ENV=development

# Client URLs (for CORS)
CLIENT_URL=http://localhost:5173,http://localhost:3000
```

### Step 2: Install Dependencies

**Server:**
```bash
cd server
npm install
```

**Client:**
```bash
cd client
npm install
```

### Step 3: Run the Application

**Terminal 1 - Start Server:**
```bash
cd server
npm run dev
```

Expected output:
```
Server running on port 5001
Connected to MongoDB
Market scheduler started
WebSocket initialized
```

**Terminal 2 - Start Client:**
```bash
cd client
npm run dev
```

Expected output:
```
VITE v5.x.x ready in XXXms
→ Local: http://localhost:5173/
```

### Step 4: Access the Application

Open your browser and navigate to: **http://localhost:5173**

You'll be logged in as "Demo User" and can:
- ✅ View all stocks
- ✅ See recommendations
- ✅ Manage watchlist
- ✅ View sectors
- ✅ See technical/fundamental analysis
- ✅ Check dashboard

## 📁 Project Structure

```
nepse-smart-advisor/
├── server/
│   ├── src/
│   │   ├── app.ts                 # Express app entry point
│   │   ├── config/
│   │   │   └── db.ts             # MongoDB connection
│   │   ├── controllers/           # Request handlers
│   │   ├── dtos/                 # ✨ Data Transfer Objects (NEW)
│   │   ├── routes/               # API routes
│   │   ├── repositories/         # ✨ Data Access Layer (NEW)
│   │   ├── services/             # Business logic
│   │   ├── models/               # Mongoose schemas
│   │   ├── middleware/           # Express middleware
│   │   ├── socket/               # WebSocket handlers
│   │   └── scheduler/            # Background jobs
│   ├── package.json
│   └── tsconfig.json
│
└── client/
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx               # No auth routes
    │   ├── pages/
    │   │   ├── Dashboard.tsx
    │   │   ├── Stocks.tsx
    │   │   ├── Recommendations.tsx
    │   │   ├── Sectors.tsx
    │   │   ├── Watchlist.tsx
    │   │   └── Profile.tsx
    │   ├── context/
    │   │   ├── AuthContext.tsx   # Simplified (demo user)
    │   │   └── MarketContext.tsx
    │   ├── components/
    │   ├── services/
    │   ├── types/
    │   └── utils/
    ├── package.json
    ├── vite.config.ts
    └── tailwind.config.ts
```

## 🔌 API Endpoints Available

All endpoints are **public** (no authentication required):

### Stocks
- `GET /api/stocks` - Get all stocks
- `GET /api/stocks/:symbol` - Get stock by symbol
- `GET /api/stocks/:symbol/prices` - Get price history
- `GET /api/stocks/:symbol/technicals` - Get technical indicators
- `GET /api/stocks/:symbol/fundamentals` - Get fundamental analysis
- `GET /api/stocks/market/overview` - Get market overview

### Recommendations
- `GET /api/recommendations` - Get all recommendations
- `GET /api/recommendations/top` - Get top recommendations
- `GET /api/recommendations/:symbol` - Get recommendation for symbol
- `GET /api/recommendations/sector/:sector` - Get sector recommendations
- `POST /api/recommendations/refresh` - Refresh recommendations

### Watchlist
- `GET /api/watchlist` - Get user's watchlist
- `POST /api/watchlist` - Add to watchlist
- `DELETE /api/watchlist/:symbol` - Remove from watchlist

### Sectors
- `GET /api/sectors` - Get all sectors
- `GET /api/sectors/:name` - Get sector details

### Health
- `GET /api/health` - Server health check

## 📊 Architecture Benefits

1. **Separation of Concerns** - Each layer has a single responsibility
2. **Reusability** - Repositories and DTOs can be reused across controllers
3. **Testability** - Easier to unit test isolated layers
4. **Maintainability** - Clear structure for future modifications
5. **Scalability** - Easy to add new repositories, services, DTOs
6. **Type Safety** - DTOs provide strong typing for requests/responses

## 🐛 Troubleshooting

### Server won't connect to MongoDB
```
Error: MongoError: connect ECONNREFUSED
```
✅ Solution: Check MongoDB is running and `MONGODB_URI` is correct in `.env`

### CORS errors in client
```
Access to XMLHttpRequest has been blocked by CORS policy
```
✅ Solution: Check `CLIENT_URL` env variable includes localhost:5173

### Client showing "Demo User" but API calls failing
```
Error: Cannot find module... 
```
✅ Solution: Run `npm install` in both server and client directories

### Port already in use
```
Error: EADDRINUSE: address already in use :::5001
```
✅ Solution: Change `PORT` in `.env` or kill the process using the port

## 🎯 Demo Features

You can now test the application in **demo mode**:

1. **No Login Required** - Default user is "Demo User"
2. **Full Access** - All features work without authentication
3. **Persistent Watchlist** - Uses default user ID
4. **Real Data** - Connects to actual MongoDB database
5. **WebSocket** - Real-time market updates via Socket.io

## 📝 Next Steps

To deploy this in production:

1. Add proper authentication (JWT, OAuth, etc.)
2. Add input validation and sanitization
3. Add rate limiting
4. Add logging and monitoring
5. Configure HTTPS
6. Setup database backups
7. Add API documentation (Swagger/OpenAPI)

---

**Happy coding! 🚀**
