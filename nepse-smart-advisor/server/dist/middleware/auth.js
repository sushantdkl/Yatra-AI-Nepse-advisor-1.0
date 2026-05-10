"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
/**
 * DEPRECATED - Authentication middleware has been removed
 * All routes are now public in demo mode
 * This middleware is kept for backward compatibility but does nothing
 */
const authMiddleware = async (req, res, next) => {
    // Demo mode: skip authentication, just continue
    next();
};
exports.authMiddleware = authMiddleware;
