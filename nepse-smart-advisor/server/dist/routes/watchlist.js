"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const watchlistController_1 = require("../controllers/watchlistController");
const router = (0, express_1.Router)();
router.get('/', watchlistController_1.getWatchlist);
router.post('/', watchlistController_1.addToWatchlist);
router.delete('/:symbol', watchlistController_1.removeFromWatchlist);
exports.default = router;
