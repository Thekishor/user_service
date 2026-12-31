import { Server as HttpServer } from "node:http";
import { Server, Socket } from "socket.io";
import { env } from "../config/env.js";
import logger, { logError } from "../config/logger.js";
import { User } from "../models/user.model.js";
import { AppError } from "../utils/AppError.js";
import { verifyJwtToken } from "../utils/jwt.tokens.js";
import { redisOperation } from "../utils/redis.operation.js";
import { AppServer } from "./socket.config.js";

let io: AppServer;

export const initializeSocket = (httpServer: HttpServer): AppServer => {
    io = new Server(httpServer, {
        cors: {
            origin: [
                "http://localhost:5173",
                "https://user-service-bay.vercel.app",
            ],
            credentials: true,
        },
    });

    // register a middleware for socket.io
    io.use(async (socket: Socket, next: (err?: Error) => void) => {

        try {
            const token = socket.handshake.auth.token;

            if (!token) {
                throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
            }

            const payload = verifyJwtToken(
                token,
                env.JWT_ACCESS_SECRET
            );

            if (!payload.sub || !payload.jti) {
                throw new AppError("Invalid Token", 401, "INVALID_TOKEN");
            }

            const isBlacklisted = await redisOperation.get(`jwt:blacklisted:${payload.jti}`);

            if (isBlacklisted) {
                throw new AppError("Token is revoked", 401, "TOKEN_REVOKED");
            }

            const user = await User.findById(payload.sub)
                .select("role isAccountActive tokenVersion")
                .lean();

            if (!user?.isAccountActive || user.tokenVersion !== payload.tokenVersion) {
                throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
            }

            socket.data.userId = String(payload.sub);
            socket.data.role = user.role;
            socket.data.jti = payload.jti;

            logger.info(`Socket authenticated for userId: ${socket.data.userId}, role: ${socket.data.role}`);

            next();

        } catch (error) {
            logError("Socket authentication error:", error);
            return next(
                error instanceof Error
                    ? error
                    : new AppError("Unauthorized", 401, "UNAUTHORIZED"));
        }
    });

    return io;

}

export const getIO = (): AppServer => {
    if (!io) {
        throw new AppError(
            "Socket.IO is not initialized.",
            500,
            "SOCKET_NOT_INITIALIZED"
        );
    }
    return io;
}