"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommendationRepository = exports.watchlistRepository = exports.stockPriceRepository = exports.stockRepository = exports.RecommendationRepository = exports.WatchlistRepository = exports.StockPriceRepository = exports.StockRepository = exports.BaseRepository = void 0;
var BaseRepository_1 = require("./BaseRepository");
Object.defineProperty(exports, "BaseRepository", { enumerable: true, get: function () { return BaseRepository_1.BaseRepository; } });
var StockRepository_1 = require("./StockRepository");
Object.defineProperty(exports, "StockRepository", { enumerable: true, get: function () { return StockRepository_1.StockRepository; } });
var StockPriceRepository_1 = require("./StockPriceRepository");
Object.defineProperty(exports, "StockPriceRepository", { enumerable: true, get: function () { return StockPriceRepository_1.StockPriceRepository; } });
var WatchlistRepository_1 = require("./WatchlistRepository");
Object.defineProperty(exports, "WatchlistRepository", { enumerable: true, get: function () { return WatchlistRepository_1.WatchlistRepository; } });
var RecommendationRepository_1 = require("./RecommendationRepository");
Object.defineProperty(exports, "RecommendationRepository", { enumerable: true, get: function () { return RecommendationRepository_1.RecommendationRepository; } });
// Create singleton instances
exports.stockRepository = new StockRepository();
exports.stockPriceRepository = new StockPriceRepository();
exports.watchlistRepository = new WatchlistRepository();
exports.recommendationRepository = new RecommendationRepository();
