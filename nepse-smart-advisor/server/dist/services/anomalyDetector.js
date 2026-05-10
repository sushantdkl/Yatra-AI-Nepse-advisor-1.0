"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectDataQualityIssues = exports.detectVolumeAnomaly = exports.detectPriceAnomaly = void 0;
const detectPriceAnomaly = (symbol, prices) => {
    if (prices.length < 21) {
        return {
            detected: false,
            type: 'price',
            severity: 'low',
            description: 'Insufficient data to detect price anomalies',
        };
    }
    const sorted = [...prices].sort((a, b) => a.date.getTime() - b.date.getTime());
    const latest = sorted[sorted.length - 1];
    const prev = sorted[sorted.length - 2];
    const change = ((latest.close - prev.close) / prev.close) * 100;
    const recent = sorted.slice(-21, -1);
    const avgVolume = recent.reduce((sum, p) => sum + (p.volume ?? 0), 0) / recent.length;
    if (Math.abs(change) > 30 &&
        (latest.volume ?? 0) < avgVolume * 0.5 &&
        avgVolume > 0) {
        return {
            detected: true,
            type: 'price',
            severity: 'high',
            description: `Extreme price move of ${change.toFixed(2)}% on low volume for ${symbol}`,
        };
    }
    // Check for 3 consecutive extreme moves (>10% moves)
    if (sorted.length >= 4) {
        const last4 = sorted.slice(-4);
        const moves = [];
        for (let i = 1; i < last4.length; i++) {
            const pct = ((last4[i].close - last4[i - 1].close) / last4[i - 1].close) * 100;
            moves.push(Math.abs(pct));
        }
        if (moves.every((m) => m > 10)) {
            return {
                detected: true,
                type: 'price',
                severity: 'medium',
                description: `Three consecutive extreme daily moves detected for ${symbol}`,
            };
        }
    }
    return {
        detected: false,
        type: 'price',
        severity: 'low',
        description: 'No significant price anomalies detected',
    };
};
exports.detectPriceAnomaly = detectPriceAnomaly;
const detectVolumeAnomaly = (symbol, volumes) => {
    if (volumes.length < 21) {
        return {
            detected: false,
            type: 'volume',
            severity: 'low',
            description: 'Insufficient data to detect volume anomalies',
        };
    }
    const latest = volumes[volumes.length - 1];
    const recent = volumes.slice(-21, -1);
    const avgVolume = recent.reduce((sum, v) => sum + (v ?? 0), 0) / recent.length;
    if (avgVolume > 0 && latest > avgVolume * 3) {
        return {
            detected: true,
            type: 'volume',
            severity: 'medium',
            description: `Volume spike detected for ${symbol}: ${latest.toFixed(0)} vs ${avgVolume.toFixed(0)} average`,
        };
    }
    return {
        detected: false,
        type: 'volume',
        severity: 'low',
        description: 'No significant volume anomalies detected',
    };
};
exports.detectVolumeAnomaly = detectVolumeAnomaly;
const detectDataQualityIssues = (data) => {
    const issues = [];
    const cleaned = [];
    const seenKeys = new Set();
    for (const item of data) {
        if (!item) {
            issues.push('Null or undefined record encountered');
            continue;
        }
        const date = item.date instanceof Date ? item.date : new Date(item.date);
        const key = `${item.symbol ?? ''}-${date.toISOString()}`;
        if (seenKeys.has(key)) {
            issues.push(`Duplicate record for ${key}`);
            continue;
        }
        if (item.close != null && item.close <= 0) {
            issues.push(`Non-positive close price detected for ${key}`);
            continue;
        }
        if (item.volume != null && item.volume < 0) {
            issues.push(`Negative volume detected for ${key}`);
            continue;
        }
        seenKeys.add(key);
        cleaned.push(item);
    }
    return { issues, cleanedData: cleaned };
};
exports.detectDataQualityIssues = detectDataQualityIssues;
