import { NextFunction, Request, Response } from "express";
import crypto from "node:crypto";
import { logError } from "../config/logger.js";
import { redis } from "../config/redis.config.js";
import { AppError } from "../utils/AppError.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IN_PROGRESS_TTL = 60;
const COMPLETED_TTL = 60 * 60 * 24; // 24 hours

export const idempotency = (scope: string) => async (req: Request, res: Response, next: NextFunction) => {
    try {
        const key = req.header("Idempotency-Key");

        if (!key || !UUID_REGEX.test(key)) {
            throw new AppError("Something went wrong. Please refresh the page and try again.", 400, "IDEMPOTENCY_KEY_INVALID");
        }

        const redisKey = `idempotency:${scope}:${key}`;
        const { email, phone } = req.body;

        // hash only non-sensitive data to avoid storing sensitive data in Redis
        const bodyHash = crypto
            .createHash("sha256")
            .update(`${email}|${phone}`)
            .digest("hex");

        const created = await redis.set(
            redisKey,
            JSON.stringify({ bodyHash, status: "in-progress" }),
            { EX: IN_PROGRESS_TTL, NX: true }
        );

        if (created !== "OK") {
            // Key already exists
            const existing = JSON.parse((await redis.get(redisKey)) || "null");

            if (existing.bodyHash !== bodyHash) {
                throw new AppError("Something went wrong with your request. Please try again.", 422, "IDEMPOTENCY_KEY_REUSED");
            }

            if (existing.status === "in-progress") {
                throw new AppError("Your request is being processed. Please wait a moment.", 425, "REQUEST_IN_PROGRESS");
            }

            // completed: return the saved response, skip the handler
            return res.status(existing.response.statusCode).json(existing.response.body);
        }

        let responseBody: unknown;
        const originalJson = res.json.bind(res);

        res.json = (body: unknown) => {
            responseBody = body;
            return originalJson(body);
        };

        res.on("finish", () => {
            const task = res.statusCode >= 200 && res.statusCode < 300
                ? redis.set(
                    redisKey,
                    JSON.stringify({
                        status: "completed",
                        bodyHash,
                        response: { statusCode: res.statusCode, body: responseBody },
                    }),
                    { EX: COMPLETED_TTL }
                )
                : redis.del(redisKey);

            task.catch((error) => {
                logError("Failed to update idempotency record", error);
            });
        });

        return next();

    } catch (error) {
        logError("Failed to process idempotency middleware", error);
        next(error);
    }
};