# NEPSE Smart Advisor - Layered Architecture Documentation

## Overview

This project implements a **clean, layered architecture** that separates concerns across different layers. Each layer has a specific responsibility and communicates with adjacent layers through well-defined interfaces (DTOs).

## Architecture Layers

### 1️⃣ Entry Point Layer (`app.ts`)

**Responsibility:** Initialize Express server, configure middleware, setup routes

**Key Responsibilities:**
- Create Express app instance
- Configure CORS, helmet, morgan
- Setup Socket.IO for real-time updates
- Register route handlers
- Setup global error handler
- Initialize database connection

**Example:**
```typescript
app.use(cors({ origin: isDev ? true : CLIENT_URLS }));
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

app.use('/api/stocks', stockRouter);
app.use('/api/recommendations', recommendationRouter);
```

---

### 2️⃣ Routes Layer (`routes/*.ts`)

**Responsibility:** Map HTTP routes to controller methods

**Key Characteristics:**
- Define REST endpoints
- Specify HTTP methods (GET, POST, PUT, DELETE)
- Mount controllers on routes
- Can include middleware (auth, validation, etc.)

**Example:** `routes/stocks.ts`
```typescript
const router = Router();
router.get('/', getAllStocks);
router.get('/:symbol', getStockBySymbol);
router.get('/:symbol/prices', getStockPrices);
export default router;
```

---

### 3️⃣ Controllers Layer (`controllers/*.ts`)

**Responsibility:** Handle HTTP requests and responses

**Key Responsibilities:**
- Extract request data (params, query, body)
- Validate input data
- Call appropriate service methods
- Format and send responses
- Handle errors and status codes

**Example:** `controllers/stockController.ts`
```typescript
export const getStockBySymbol = async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const stock = await stockService.getBySymbol(symbol);
    res.json(stock);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching stock' });
  }
};
```

---

### 4️⃣ DTOs Layer (`dtos/*.ts`) - ✨ NEW

**Responsibility:** Define request/response schemas for type safety

**Key Characteristics:**
- TypeScript interfaces for input validation
- TypeScript interfaces for response serialization
- Separates API contract from internal models
- Enables frontend to know exact data shape

**Benefits:**
- ✅ Type safety at API boundaries
- ✅ Documentation of API contracts
- ✅ Easy refactoring of internal models
- ✅ Frontend/Backend contract clarity

**Example:** `dtos/stockDTO.ts`
```typescript
// Request DTOs
export interface CreateStockRequest {
  symbol: string;
  name: string;
  sector: string;
}

// Response DTOs
export interface StockResponse {
  _id: string;
  symbol: string;
  name: string;
  sector: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockPriceResponse {
  _id: string;
  symbol: string;
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}
```

**Usage in Controller:**
```typescript
export const getStockBySymbol = async (
  req: Request,
  res: Response
): Promise<void> => {
  const response: StockResponse = await stockService.getBySymbol(
    req.params.symbol
  );
  res.json(response);
};
```

---

### 5️⃣ Repository Layer (`repositories/*.ts`) - ✨ NEW

**Responsibility:** Abstract database operations from business logic

**Key Characteristics:**
- Implements common CRUD operations
- Encapsulates database queries
- Provides data access methods
- Can switch databases without changing services

**Benefits:**
- ✅ Services don't know about database details
- ✅ Reusable CRUD operations across different entities
- ✅ Easy to mock for testing
- ✅ Centralized query logic

**Base Repository Class:**
```typescript
export abstract class BaseRepository<T extends Document> {
  async findAll(filter = {}): Promise<T[]>
  async findOne(filter): Promise<T | null>
  async findById(id: string): Promise<T | null>
  async create(data): Promise<T>
  async update(filter, update): Promise<T | null>
  async delete(filter): Promise<boolean>
  async count(filter = {}): Promise<number>
  async findWithPagination(filter, page, limit, sort)
  async insertMany(documents): Promise<T[]>
  async updateMany(filter, update): Promise<number>
  async deleteMany(filter): Promise<number>
}
```

**Concrete Repository:**
```typescript
export class StockRepository extends BaseRepository<IStock> {
  constructor() {
    super(Stock);
  }

  async findBySymbol(symbol: string): Promise<IStock | null> {
    return this.findOne({ symbol: symbol.toUpperCase() });
  }

  async findBySector(sector: string): Promise<IStock[]> {
    return this.findAll({ sector: sector.toLowerCase() });
  }

  async search(query: string): Promise<IStock[]> {
    return this.findAll({
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { symbol: { $regex: query, $options: 'i' } }
      ]
    });
  }

  async getTopByMarketCap(limit: number = 10): Promise<IStock[]> {
    return this.model
      .find()
      .sort({ marketCap: -1 })
      .limit(limit)
      .lean();
  }
}
```

**Singleton Pattern for Easy Access:**
```typescript
// repositories/index.ts
export const stockRepository = new StockRepository();
export const stockPriceRepository = new StockPriceRepository();
export const watchlistRepository = new WatchlistRepository();

// Usage in services:
import { stockRepository } from '../repositories';

const stock = await stockRepository.findBySymbol('AAPL');
```

---

### 6️⃣ Services Layer (`services/*.ts`)

**Responsibility:** Implement business logic and data processing

**Key Responsibilities:**
- Perform complex business operations
- Orchestrate multiple repositories
- Transform data
- Apply business rules

**Example:** `services/recommendationEngine.ts`
```typescript
export const generateRecommendations = async (
  symbol: string
): Promise<Recommendation> => {
  // Get stock data
  const stock = await stockRepository.findBySymbol(symbol);
  if (!stock) throw new Error('Stock not found');

  // Get price history
  const prices = await stockPriceRepository.getPriceHistory(symbol);
  
  // Perform technical analysis
  const technicalScore = await technicalAnalysis(prices);
  
  // Perform fundamental analysis
  const fundamentalScore = await fundamentalAnalysis(symbol);
  
  // Combine scores
  const confidence = (technicalScore + fundamentalScore) / 2;
  const action = confidence > 70 ? 'BUY' : 'HOLD';
  
  // Save recommendation
  return recommendationRepository.create({
    symbol,
    action,
    confidence,
    reasoning: `Technical: ${technicalScore}, Fundamental: ${fundamentalScore}`
  });
};
```

---

### 7️⃣ Models Layer (`models/*.ts`)

**Responsibility:** Define database schemas and document structure

**Key Characteristics:**
- Mongoose schemas
- Database validation
- Pre/post hooks
- Instance methods

**Example:** `models/Stock.ts`
```typescript
import { Schema, model, Document } from 'mongoose';

export interface IStock extends Document {
  symbol: string;
  name: string;
  sector: string;
  marketCap?: number;
  createdAt: Date;
  updatedAt: Date;
}

const stockSchema = new Schema<IStock>(
  {
    symbol: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    sector: { type: String, required: true },
    marketCap: Number,
  },
  { timestamps: true }
);

stockSchema.index({ symbol: 1 });
stockSchema.index({ sector: 1 });

export const Stock = model<IStock>('Stock', stockSchema);
```

---

### 8️⃣ Database Layer

**Responsibility:** Persist and retrieve data

MongoDB features used:
- Collections for each entity
- Indexes for performance
- Aggregation pipelines for complex queries
- TTL indexes for auto-expiring data

---

## Data Flow Example: Get Stock by Symbol

```
HTTP Request: GET /api/stocks/AAPL
        ↓
    Route Handler (routes/stocks.ts)
        ↓
    Controller: getStockBySymbol (controllers/stockController.ts)
        ├─ Extract symbol from req.params
        ├─ Call service
        └─ Send response
        ↓
    Service: getStockBySymbol (services/stockService.ts)
        └─ Call repository
        ↓
    Repository: findBySymbol (repositories/StockRepository.ts)
        └─ Query database
        ↓
    Database: MongoDB
        └─ Find stock document
        ↓
    Response: StockResponse (dtos/stockDTO.ts)
        └─ Format as JSON
        ↓
HTTP Response: { _id, symbol, name, sector, ... }
```

---

## File Organization

### DTOs (`dtos/`)
```
dtos/
├── index.ts                  # Barrel export
├── commonDTO.ts             # Generic response types
├── stockDTO.ts              # Stock-related DTOs
├── recommendationDTO.ts     # Recommendation DTOs
├── watchlistDTO.ts          # Watchlist DTOs
└── sectorDTO.ts             # Sector DTOs
```

### Repositories (`repositories/`)
```
repositories/
├── index.ts                     # Singleton instances
├── BaseRepository.ts            # Abstract base class
├── StockRepository.ts           # Stock operations
├── StockPriceRepository.ts      # Price operations
├── WatchlistRepository.ts       # Watchlist operations
└── RecommendationRepository.ts  # Recommendation operations
```

---

## Design Patterns Used

### 1. Repository Pattern
- Abstract data access logic
- Make services independent of database
- Easier testing with mocks

### 2. DTO Pattern
- Define clear API contracts
- Separate internal models from API responses
- Type safety for frontend/backend communication

### 3. Singleton Pattern (Repositories)
```typescript
// Create single instance for each repository
export const stockRepository = new StockRepository();

// Import and use anywhere
import { stockRepository } from '../repositories';
```

### 4. Dependency Injection (Implicit)
```typescript
// Services get repositories via constructor
class StockService {
  constructor(private repo = stockRepository) {}
}
```

---

## How to Extend

### Adding a New Entity (e.g., User Portfolios)

**1. Create DTO:**
```typescript
// dtos/portfolioDTO.ts
export interface PortfolioResponse {
  _id: string;
  userId: string;
  holdings: string[];
  totalValue: number;
}
```

**2. Create Repository:**
```typescript
// repositories/PortfolioRepository.ts
export class PortfolioRepository extends BaseRepository<IPortfolio> {
  async getByUserId(userId: string) {
    return this.findOne({ userId });
  }
}
```

**3. Create Service:**
```typescript
// services/portfolioService.ts
export const getUserPortfolio = async (userId: string) => {
  return portfolioRepository.getByUserId(userId);
};
```

**4. Create Controller:**
```typescript
// controllers/portfolioController.ts
export const getPortfolio = async (req: Request, res: Response) => {
  const portfolio = await portfolioService.getUserPortfolio(req.params.userId);
  res.json(portfolio);
};
```

**5. Create Route:**
```typescript
// routes/portfolio.ts
router.get('/:userId', getPortfolio);
```

---

## Benefits of This Architecture

| Benefit | Why |
|---------|-----|
| **Separation of Concerns** | Each layer has one responsibility |
| **Testability** | Easy to mock repositories and services |
| **Reusability** | DTOs and repositories used across endpoints |
| **Maintainability** | Clear structure, easy to find code |
| **Scalability** | Easy to add new features without modifying existing code |
| **Type Safety** | Full TypeScript support throughout |
| **Flexibility** | Can swap databases or change business logic easily |
| **Documentation** | Code structure serves as documentation |

---

## Best Practices

✅ **DO:**
- Use repositories for all database operations
- Define DTOs for API responses
- Keep controllers thin (just request/response handling)
- Keep services focused on business logic
- Use TypeScript interfaces extensively

❌ **DON'T:**
- Access database directly from controllers
- Expose internal models in API responses
- Put business logic in controllers
- Create tight coupling between layers
- Skip type definitions

---

**This architecture ensures clean, maintainable, and scalable code! 🚀**
