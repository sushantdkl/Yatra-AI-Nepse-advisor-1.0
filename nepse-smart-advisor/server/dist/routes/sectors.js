"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sectorController_1 = require("../controllers/sectorController");
const router = (0, express_1.Router)();
router.get('/', sectorController_1.getAllSectors);
router.get('/:sector/stocks', sectorController_1.getSectorStocks);
exports.default = router;
