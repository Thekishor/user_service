import { Request, Response } from "express";
import rateLimit from "express-rate-limit";
import RedisStore from "rate-limit-redis";
import { redis } from "./redis.config.js";

const createRateLimitHandler = (message: string) => {
    return (req: Request, res: Response) => {
        const resetTime = req.rateLimit?.resetTime;

        // at least 1 second, never 0 or negative
        const retryAfterSec = Math.max(
            1,
            resetTime
                ? Math.ceil((resetTime.getTime() - Date.now()) / 1000)
                : 60,
        );

        // total minutes first
        const totalMinutes = Math.ceil(retryAfterSec / 60);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        let retryMessage: string;

        if (hours > 0) {
            retryMessage =
                minutes > 0
                    ? `Please try again in ${hours}h ${minutes}m.`
                    : `Please try again in ${hours}h.`;
        } else {
            retryMessage = `Please try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`;
        }

        // standard header so the frontend can show a countdown
        res.set("Retry-After", String(retryAfterSec));

        return res.status(429).json({
            message: `${message} ${retryMessage}`,
        });
    };
};

export function createRateLimiters() {
    return {

        //global rate limiter
        globalRateLimiter: rateLimit({
            windowMs: 60 * 1000,
            max: 1000,
            validate: { singleCount: false },
            standardHeaders: false,
            legacyHeaders: false,
            store: new RedisStore({
                sendCommand: (...args: string[]) => redis.sendCommand(args),
                prefix: "rl:global:",
            }),
            handler: createRateLimitHandler("Too many requests."),
        }),

        // login rate limiter
        loginRateLimiter: rateLimit({
            windowMs: 15 * 60 * 1000,
            max: 15,
            validate: { singleCount: false },
            standardHeaders: false,
            legacyHeaders: false,
            store: new RedisStore({
                sendCommand: (...args: string[]) => redis.sendCommand(args),
                prefix: "rl:login:",
            }),
            handler: createRateLimitHandler(
                "Too many login attempts.",
            ),
        }),

        // register rate limiting
        registerRateLimiter: rateLimit({
            windowMs: 15 * 60 * 1000,
            max: 20,
            validate: { singleCount: false },
            standardHeaders: false,
            legacyHeaders: false,
            store: new RedisStore({
                sendCommand: (...args: string[]) => redis.sendCommand(args),
                prefix: "rl:register:",
            }),
            handler: createRateLimitHandler(
                "Too many register attempts.",
            ),
        }),
    }
}