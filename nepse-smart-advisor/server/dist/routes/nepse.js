"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const nepseController_1 = require("../controllers/nepseController");
const router = (0, express_1.Router)();
// NEPSE API endpoints
router.get('/health', nepseController_1.getHealth);
router.get('/summary', nepseController_1.getSummary);
router.get('/live', nepseController_1.getLiveMarket);
router.get('/price-volume', nepseController_1.getPriceVolume);
router.get('/top-gainers', nepseController_1.getTopGainers);
router.get('/top-losers', nepseController_1.getTopLosers);
router.get('/companies', nepseController_1.getCompanies);
router.get('/index', nepseController_1.getIndex);
router.get('/validate/:symbol', nepseController_1.validateSymbol);
router.get('/suggestions/:symbol', nepseController_1.getSuggestions);
router.get('/status', nepseController_1.getStatus);
router.post('/cache-clear', nepseController_1.clearCacheEndpoint);
exports.default = router;
