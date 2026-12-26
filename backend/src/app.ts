import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import logger from "./config/logger.js";
import { createRateLimiters } from "./config/rate-limiter.js";
import { errorHandler } from "./middleware/errorHandler.middleware.js";
import adminRouter from "./routes/admin.routes.js";
import { authRoutes } from "./routes/auth.routes.js";
import notesRoute from "./routes/notes.routes.js";
import { AppError } from "./utils/AppError.js";

export const createApp = (rateLimiters: ReturnType<typeof createRateLimiters>) => {

    const app = express();

    app.set("trust proxy", 1);
    app.disable("x-powered-by");

    const allowedOrigins = new Set([
        "http://localhost:5173",
        "http://localhost:5000",
        "https://user-service-bay.vercel.app",
    ]);

    app.use(
        cors({
            origin(origin, callback) {
                if (!origin || allowedOrigins.has(origin)) {
                    return callback(null, true);
                }

                callback(
                    new AppError(
                        `Origin ${origin} is not allowed by CORS`,
                        403,
                        "CORS_ERROR",
                    ),
                );
            },
            credentials: true,
        }),
    );

    // helmet after cors so it doesn't interfere with CORS headers
    app.use(helmet());
    app.use(compression());
    app.use(express.json({
        limit: "20kb",
    }));
    app.use(express.urlencoded({ extended: false }));
    app.use(cookieParser());

    //request logging
    app.use((req: Request, res: Response, next: NextFunction) => {

        const start = Date.now();

        res.on("finish", () => {
            logger.info("HTTP Request Completed", {

                // identification of the request
                method: req.method,
                url: req.url,
                route: req.route?.path,
                params: req.params || {},
                query: req.query,

                // client information
                ip: req.ip,
                userAgent: req.get("User-Agent"),
                referer: req.get("Referer"),
                origin: req.get("Origin"),

                // request details
                contentType: req.get("Content-Type"),
                contentLength: req.get("Content-Length"),
                protocol: req.protocol,
                host: req.hostname,

                // response details
                statusCode: res.statusCode,
                duration: `${Date.now() - start}ms`,
                responseSize: res.getHeader("Content-Length"),
                responseType: res.getHeader("Content-Type"),
            })
        });

        next();
    });

    app.get("/health", (_req: Request, res: Response) => {
        res.status(200).json({
            status: "ok",
            message: "User service is healthy and running",
            timestamp: new Date().toISOString(),
        });
    });

    // global rate limiting first
    // protects every single route under /api/v1
    app.use("/api/v1", rateLimiters.globalRateLimiter);

    app.use("/api/v1/auth", authRoutes(rateLimiters));
    app.use("/api/v1/admin", adminRouter);
    app.use("/api/v1", notesRoute);

    app.use(errorHandler);

    return app;
}