"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const socket_io_1 = require("socket.io");
const db_1 = require("./config/db");
const stocks_1 = __importDefault(require("./routes/stocks"));
const recommendations_1 = __importDefault(require("./routes/recommendations"));
const sectors_1 = __importDefault(require("./routes/sectors"));
const watchlist_1 = __importDefault(require("./routes/watchlist"));
const nepse_1 = __importDefault(require("./routes/nepse"));
const errorHandler_1 = require("./middleware/errorHandler");
const marketSocket_1 = require("./socket/marketSocket");
const marketScheduler_1 = require("./scheduler/marketScheduler");
dotenv_1.default.config();
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
const rawClientUrl = process.env.CLIENT_URL ||
    'http://localhost:5173,http://localhost:5176,http://localhost:5178,http://localhost:5179,http://localhost:5180,http://localhost:5181';
const CLIENT_URLS = rawClientUrl.split(',').map((u) => u.trim());
const isDev = process.env.NODE_ENV !== 'production';
const io = new socket_io_1.Server(server, {
    cors: {
        // In development, allow any origin (e.g. any Vite dev port)
        origin: isDev ? true : CLIENT_URLS,
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
});
app.use((0, cors_1.default)({
    // In development, reflect the request origin to avoid CORS issues
    origin: isDev ? true : CLIENT_URLS,
}));
app.use((0, helmet_1.default)());
app.use((0, morgan_1.default)('dev'));
app.use(express_1.default.json());
app.use('/api/stocks', stocks_1.default);
app.use('/api/recommendations', recommendations_1.default);
app.use('/api/sectors', sectors_1.default);
app.use('/api/watchlist', watchlist_1.default);
app.use('/api/nepse', nepse_1.default);
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'ok',
        time: new Date().toISOString(),
    });
});
// Global error handler should be registered after all routes
app.use(errorHandler_1.errorHandler);
const PORT = Number(process.env.PORT) || 5001;
const start = async () => {
    await (0, db_1.connectDB)();
    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        (0, marketSocket_1.initializeSocket)(io);
        (0, marketScheduler_1.startScheduler)(io);
    });
};
start().catch((err) => {
    console.error('Failed to start server', err);
});
