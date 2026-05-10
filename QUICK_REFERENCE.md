# NEPSE Smart Advisor - Quick Reference Guide

## 🚀 Quick Start (5 Minutes)

```bash
# 1. Install dependencies
cd server && npm install
cd ../client && npm install

# 2. Setup environment
# Create server/.env file:
MONGODB_URI=mongodb://localhost:27017/nepse-smart-advisor
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# 3. Run server (Terminal 1)
cd server
npm run dev

# 4. Run client (Terminal 2)
cd client
npm run dev

# 5. Open browser
# http://localhost:5173
```

---

## 📁 Where to Find Things

| What | Where |
|------|-------|
| API routes | `server/src/routes/` |
| API logic | `server/src/controllers/` |
| Database operations | `server/src/repositories/` |
| Business logic | `server/src/services/` |
| Data models | `server/src/models/` |
| API response types | `server/src/dtos/` |
| Pages | `client/src/pages/` |
| Components | `client/src/components/` |
| Context/State | `client/src/context/` |

---

## 🔍 Request Flow (Simplified)

```
Browser Request
    ↓ (HTTP)
Route Handler (routes/*)
    ↓
Controller (controllers/*)
    ↓
Service (services/*)
    ↓
Repository (repositories/*)
    ↓
Database (MongoDB)
```

---

## 💾 Available Repositories

Each repository has these methods:

```typescript
// Find
await repo.findAll(filter)
await repo.findOne(filter)
await repo.findById(id)
await repo.findWithPagination(filter, page, limit)

// Create
await repo.create(data)
await repo.insertMany([data1, data2])

// Update
await repo.update(filter, update)
await repo.updateById(id, update)
await repo.updateMany(filter, update)

// Delete
await repo.delete(filter)
await repo.deleteById(id)
await repo.deleteMany(filter)

// Count
await repo.count(filter)
```

---

## 🎯 Adding a New Feature

### Example: Add "Trending Stocks"

**Step 1: Add to Repository**
```typescript
// repositories/StockRepository.ts
async getTrending(days: number = 7): Promise<IStock[]> {
  // Implementation
}
```

**Step 2: Add to Service**
```typescript
// services/stockService.ts
export const getTrendingStocks = async (days: number = 7) => {
  return stockRepository.getTrending(days);
};
```

**Step 3: Add to Controller**
```typescript
// controllers/stockController.ts
export const getTrendingStocks = async (req: Request, res: Response) => {
  const stocks = await stockService.getTrendingStocks(7);
  res.json(stocks);
};
```

**Step 4: Add to Routes**
```typescript
// routes/stocks.ts
router.get('/trending', getTrendingStocks);
```

**Step 5: Add DTO (if needed)**
```typescript
// dtos/stockDTO.ts
export interface TrendingStocksResponse {
  stocks: StockResponse[];
  period: number;
}
```

**Step 6: Create Page (Client)**
```typescript
// client/src/pages/Trending.tsx
// Fetch and display trending stocks
```

---

## 🧪 Testing Endpoints

### Using cURL

```bash
# Get all stocks
curl http://localhost:5001/api/stocks

# Get specific stock
curl http://localhost:5001/api/stocks/AAPL

# Get recommendations
curl http://localhost:5001/api/recommendations/top

# Add to watchlist
curl -X POST http://localhost:5001/api/watchlist \
  -H "Content-Type: application/json" \
  -d '{"symbol":"AAPL"}'

# Get watchlist
curl http://localhost:5001/api/watchlist
```

### Using Postman

1. Import collection (if available)
2. Set base URL: `http://localhost:5001/api`
3. Test endpoints

---

## 🔐 No Authentication Needed!

All endpoints are public. The app uses a default "Demo User":

```typescript
{
  id: 'default-user',
  name: 'Demo User',
  email: 'demo@nepse.local'
}
```

To add authentication later:
1. Uncomment auth middleware
2. Implement JWT verification
3. Store tokens in localStorage

---

## 📊 API Endpoints

### Stocks
```
GET  /api/stocks                    # All stocks
GET  /api/stocks/:symbol            # Single stock
GET  /api/stocks/:symbol/prices     # Price history
GET  /api/stocks/:symbol/technicals # Technical indicators
GET  /api/stocks/:symbol/fundamentals # Fundamental data
GET  /api/stocks/market/overview    # Market overview
```

### Recommendations
```
GET  /api/recommendations           # All recommendations
GET  /api/recommendations/top       # Top recommendations
GET  /api/recommendations/:symbol   # For specific stock
GET  /api/recommendations/sector/:sector # By sector
POST /api/recommendations/refresh   # Refresh all
```

### Watchlist
```
GET  /api/watchlist                 # Get user's list
POST /api/watchlist                 # Add stock
DELETE /api/watchlist/:symbol       # Remove stock
```

### Sectors
```
GET  /api/sectors                   # All sectors
GET  /api/sectors/:name             # Sector details
```

### Health
```
GET  /api/health                    # Server status
```

---

## 🛠️ Common Commands

```bash
# Development
npm run dev              # Start dev server
npm run build           # Build for production
npm start               # Run built server

# Database
npm run seed            # Seed initial data

# Cleanup
npm install             # Install dependencies
npm ci                  # Clean install
rm -rf node_modules     # Remove modules
```

---

## 🐛 Common Issues & Solutions

### MongoDB Connection Error
```
Error: MongoError: connect ECONNREFUSED
```
✅ Check: `mongod` is running, `MONGODB_URI` is correct

### CORS Error
```
Access to XMLHttpRequest blocked by CORS
```
✅ Check: `CLIENT_URL` includes your client URL

### Port Already in Use
```
Error: EADDRINUSE: address already in use :::5001
```
✅ Change `PORT` in `.env` or kill process using port

### Type Errors
```
Cannot find module '...' or its type definitions
```
✅ Run: `npm install`, check imports

---

## 📚 File Templates

### New Controller
```typescript
import { Request, Response } from 'express';
import * as service from '../services/yourService';

export const getAll = async (req: Request, res: Response) => {
  try {
    const data = await service.getAll();
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: 'Error' });
  }
};

export const getById = async (req: Request, res: Response) => {
  try {
    const data = await service.getById(req.params.id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: 'Error' });
  }
};
```

### New Repository
```typescript
import { BaseRepository } from './BaseRepository';
import { Model, IYourModel } from '../models/YourModel';

export class YourRepository extends BaseRepository<IYourModel> {
  constructor() {
    super(Model);
  }

  // Add custom methods
  async findByCustomField(value: string) {
    return this.findOne({ customField: value });
  }
}
```

### New Service
```typescript
import { yourRepository } from '../repositories';

export const getAll = async () => {
  return yourRepository.findAll();
};

export const getById = async (id: string) => {
  return yourRepository.findById(id);
};

export const create = async (data) => {
  return yourRepository.create(data);
};
```

---

## 🎓 Learning Resources

- **Express.js** - https://expressjs.com
- **Mongoose** - https://mongoosejs.com
- **TypeScript** - https://www.typescriptlang.org
- **React** - https://react.dev
- **Socket.io** - https://socket.io

---

## 🤝 Contributing

1. Create new branch for feature
2. Follow existing code patterns
3. Add DTOs for new endpoints
4. Create repositories for new entities
5. Test before committing
6. Create PR with description

---

**Happy coding! 🚀**

For detailed architecture info, see `ARCHITECTURE.md`  
For setup instructions, see `SETUP_AND_RUN.md`
