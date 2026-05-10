"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const stocks_1 = __importDefault(require("./stocks"));
const recommendations_1 = __importDefault(require("./recommendations"));
const sectors_1 = __importDefault(require("./sectors"));
const watchlist_1 = __importDefault(require("./watchlist"));
const router = (0, express_1.Router)();
router.use('/stocks', stocks_1.default);
router.use('/recommendations', recommendations_1.default);
router.use('/sectors', sectors_1.default);
router.use('/watchlist', watchlist_1.default);
exports.default = router;
