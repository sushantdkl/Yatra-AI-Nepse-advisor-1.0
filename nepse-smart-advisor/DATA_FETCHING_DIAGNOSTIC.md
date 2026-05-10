# NEPSE REAL-TIME DATA FETCHING - DIAGNOSTIC REPORT

## Executive Summary
✅ **No Mock Data is Being Created** - All mock data generation, CSV imports, and fallbacks have been **COMPLETELY REMOVED**
⛔ **Real-Time Data Fetching FAILED** - The application attempts to fetch real data from live NEPSE sources but fails
❌ **Database Cannot Be Seeded** - Application crashes if real data is not available

---

## Current Seed Execution Result

```
MongoDB connected
Connected to MongoDB for seeding
Fetching real-time data from live sources (no mock fallback)
Starting data population...
Attempting to fetch real data from NEPSE official API...
No data from NEPSE API, trying Merolagani...
Fetched 0 stocks from Merolagani API
No data from Merolagani, trying NepseAlpha...

❌ ERROR: No real-time data available from NEPSE, Merolagani, or NepseAlpha. 
   Mock data is disabled by configuration.
```

---

## Why Real-Time Data Sources Are Failing

### 1. **NEPSE Official API Endpoints**
**Status**: ❌ **DNS Resolution Failed** (Status Code: 000)

**Tested Endpoints**:
- `https://api.nepse.com.np/api/latest/trade/common`
- `https://nepse.com.np/api/stock/tradedSummary`
- `https://www.nepse.com.np/api/stock/tradedSummary`

**Reason for Failure**: 
- `getaddrinfo ENOTFOUND www.nepse.com.np` - Domain name cannot be resolved
- Possible causes:
  - The domain may be unreachable from your network
  - DNS server cannot resolve Nepali domain (.np)
  - Firewall/ISP blocking
  - Domain no longer exists or is down

**Code Location**: `/server/src/scrapers/merolaganiScraper.ts` (Lines 76-104)

---

### 2. **Merolagani API**
**Status**: ⚠️ **Returns 404 Not Found** (Status Code: 404)

**Tested Endpoint**: `https://merolagani.com/api/Company`

**Server Response**:
```html
<h1>Page not found</h1>
<p>The page you are looking for could not be found.</p>
```

**Reason for Failure**:
- The API endpoint `/api/Company` does not exist on this server
- Merolagani may require:
  - Different endpoint path (not `/api/Company`)
  - Authentication headers or API key
  - Session/cookie validation
  - HTML table scraping instead of JSON API

**Code Location**: `/server/src/scrapers/merolaganiScraper.ts` (Lines 17-48)

**Attempted Alternative**: Also tried scraping HTML from `https://merolagani.com/flash-market` - no structured data found

---

### 3. **NepseAlpha API**
**Status**: ❌ **DNS Resolution Failed** (Status Code: 000)

**Tested Endpoints**:
- `https://api.nepsealpha.com/api/stocks`
- `https://nepsealpha.com/api/stocks`
- `https://www.nepsealpha.com/api/stocks`

**Reason for Failure**:
- DNS cannot resolve the domain
- Possible causes: Same as NEPSE (domain unreachable, down, or blocked)

**Code Location**: `/server/src/scrapers/nepseAlphaScraper.ts` (Lines 9-58)

---

## Mock Data - COMPLETELY REMOVED ✅

The following mock data generation mechanisms have been **DELETED**:

1. ✅ **`generateMockPriceHistory()` function** - REMOVED
   - File: `/server/src/services/dataAggregator.ts`
   - Reason: Strictly enforced real-time data only

2. ✅ **`SAMPLE_STOCKS` constant** - REMOVED
   - File: `/server/src/services/dataAggregator.ts`
   - Reason: No mock stock symbols allowed

3. ✅ **Fallback to Mock Data in `populateDatabase()`** - REMOVED
   - File: `/server/src/services/dataAggregator.ts`
   - Reason: Now throws error instead of falling back

4. ✅ **Mock Price Generation in Stock Controller** - REMOVED
   - File: `/server/src/controllers/stockController.ts` (getStockPrices endpoint)
   - Now returns: `404 Not Found` if no real data exists

5. ✅ **CSV Import Fallback** - REMOVED
   - File: `/server/src/seeds/seedData.ts`
   - Deleted: `/server/src/seeds/csvImport.ts`

6. ✅ **Sample NEPSE Data CSV** - DELETED
   - File: `/server/data/sample-nepse-data.csv`
   - Reason: Cannot seed with mock CSV data

7. ✅ **CSV Importer Utility** - DELETED
   - File: `/server/src/scrapers/csvImporter.ts`
   - Reason: Not needed without CSV fallback

---

## Current Data Flow (Real-Time Only)

```
Seed Command
    ↓
connectDB() → MongoDB Connected
    ↓
populateDatabase()
    ↓
  Try fetchNepseOfficialData()  →  ❌ FAILS (DNS)
    ↓
  Try fetchMerolaganiData()     →  ❌ FAILS (404)
    ↓
  Try fetchNepseAlphaData()     →  ❌ FAILS (DNS)
    ↓
  Throw Error: "No real-time data available"
    ↓
❌ SEED FAILS - NO DATABASE SEEDING
```

---

## API Calls Being Made (in order)

| Source | Endpoint | Expected Format | Status |
|--------|----------|-----------------|--------|
| NEPSE Official | `api.nepse.com.np/api/latest/trade/common` | JSON Array | ❌ DNS Error |
| NEPSE Official | `nepse.com.np/api/stock/tradedSummary` | JSON Array | ❌ DNS Error |
| NEPSE Official | `www.nepse.com.np/api/stock/tradedSummary` | JSON Array | ❌ DNS Error |
| Merolagani | `merolagani.com/api/Company` | JSON Array | ❌ 404 Not Found |
| NepseAlpha | `api.nepsealpha.com/api/stocks` | JSON Array | ❌ DNS Error |
| NepseAlpha | `nepsealpha.com/api/stocks` | JSON Array | ❌ DNS Error |
| NepseAlpha | `www.nepsealpha.com/api/stocks` | JSON Array | ❌ DNS Error |

---

## Code Changes Made to Enforce Real-Time Data

### 1. `/server/src/services/dataAggregator.ts`
```typescript
// BEFORE: Multiple fallback layers
if (realStocks.length === 0) {
  console.log('No real data available, using mock data as fallback');
  // ... generate mock data
}

// AFTER: Strict error on failure
if (realStocks.length === 0) {
  throw new Error(
    'No real-time data available from NEPSE, Merolagani, or NepseAlpha. ' +
      'Mock data is disabled by configuration.'
  );
}
```

**Changes**:
- ✅ Removed `SAMPLE_STOCKS` array
- ✅ Removed `generateMockPriceHistory()` function
- ✅ Removed `getSectorBasePrice()` function
- ✅ Removed all fallback-to-mock logic
- ✅ Now throws error if no real data found

### 2. `/server/src/controllers/stockController.ts`
```typescript
// BEFORE: Generate mock if no data
if (!prices.length) {
  const generated = await generateMockPriceHistory(symbol, days);
  prices = generated as any[];
}

// AFTER: Return 404 if no data
if (!prices.length) {
  return res
    .status(404)
    .json({ success: false, message: 'No price data available for symbol' });
}
```

**Changes**:
- ✅ Removed mock price generation on endpoint
- ✅ Removed `generateMockPriceHistory` import

### 3. `/server/src/seeds/seedData.ts`
```typescript
// BEFORE: Try CSV, then scrapers, then mock
if (fs.existsSync(csvPath)) {
  // Import CSV
} else {
  // Use live scrapers or mock
}

// AFTER: Only live data, no fallbacks
console.log('Fetching real-time data from live sources (no mock fallback)');
await populateDatabase();
```

**Changes**:
- ✅ Removed CSV import logic
- ✅ Removed `fs` and `path` imports
- ✅ Simplified to only call `populateDatabase()`

---

## Solutions to Enable Data Fetching

### Option 1: Fix Network Access
```bash
# Test DNS resolution
nslookup nepse.com.np
nslookup merolagani.com
nslookup nepsealpha.com

# If DNS fails, check:
# - Internet connectivity: ping google.com
# - DNS configuration: cat /etc/resolv.conf
# - Try different DNS: 8.8.8.8 (Google DNS)
```

### Option 2: Configure Proxy (if behind corporate firewall)
```bash
export HTTP_PROXY=http://proxy:port
export HTTPS_PROXY=http://proxy:port
npm run seed
```

### Option 3: Use VPN to Access Nepali Services
Some NEPSE data sources may be geo-blocked or restricted. Use VPN to Nepal.

### Option 4: Find Working Alternative API
Update scrapers with working NEPSE data endpoints:
```typescript
// Example: If you find a working endpoint
const response = await axios.get('https://working-nepse-api.com/data', {
  headers: {...},
  timeout: 10000
});
```

---

## Strict Configuration: NO MOCK DATA ALLOWED

The following restrictions are now enforced:

1. **❌ NO SAMPLE STOCKS** - `SAMPLE_STOCKS` array deleted
2. **❌ NO MOCK GENERATION** - `generateMockPriceHistory()` deleted
3. **❌ NO FALLBACK LOGIC** - All try/catch-to-mock removed
4. **❌ NO CSV IMPORTS** - CSV seeding disabled
5. **❌ NO ENDPOINT FALLBACK** - Controllers return 404, not mock data
6. ✅ **REAL DATA ONLY** - Must fetch from live NEPSE sources

---

## How to Proceed

1. **Verify Network**: Ensure your network can reach `merolagani.com`
2. **Find Working API**: Identify a NEPSE data source that's accessible from your location
3. **Update Scrapers**: Modify `/server/src/scrapers/merolaganiScraper.ts` with correct endpoint
4. **Test Endpoint**: Use `curl` to verify the endpoint returns valid data
5. **Run Seed**: Once working, `npm run seed` will populate database

---

## API Verification Script

Run this to test all NEPSE data sources:

```bash
echo "Testing NEPSE API connectivity..."

echo -n "NEPSE Official (api.nepse.com.np): "
curl -s -o /dev/null -w '%{http_code}\n' https://api.nepse.com.np/api/latest/trade/common

echo -n "NEPSE Official (nepse.com.np): "
curl -s -o /dev/null -w '%{http_code}\n' https://nepse.com.np/api/stock/tradedSummary

echo -n "Merolagani: "
curl -s -o /dev/null -w '%{http_code}\n' https://merolagani.com/api/Company

echo -n "NepseAlpha: "
curl -s -o /dev/null -w '%{http_code}\n' https://api.nepsealpha.com/api/stocks

echo "Done!"
```

---

## Contact Alternative

If you need to use the application without real-time data while waiting for API access:
- ⚠️ Re-enable mock data generation (NOT recommended for production)
- 🔄 Use CSV import with your own NEPSE data export
- 📊 Contact NEPSE for official API access

---

**Report Generated**: May 10, 2026
**Status**: ⛔ **REAL-TIME DATA REQUIRED** - Application cannot run without live NEPSE data
