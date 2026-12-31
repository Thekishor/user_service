import { Socket } from "socket.io";
import logger from "../config/logger.js";
import { AppServer } from "./socket.config.js";

export class SocketHandler {

    // listening (io is the whole Socket.IO Server)
    // socket is one client's connection
    public static register(io: AppServer): void {
        // server: a new client connected
        io.on("connection", async (socket: Socket) => {
            logger.info(`Client connected: ${socket.id}`);

            // all devices belonging to user are in the same room.
            const userId = socket.data.userId;
            logger.info(`User connected: ${userId}, Socket ID: ${socket.id}`);
            await socket.join(`user:${userId}`);

            // if the user is an admin, join the admins room
            if (socket.data.role === "admin") {
                await socket.join("admins");
                logger.info(`Admin connected or joined in room admins: ${socket.id}`);
            }

            this.handleError(socket);
            this.handleDisconnect(socket);
        });

    }

    private static handleError(socket: Socket): void {
        socket.on("error", (err) => {
            logger.error(`Error: ${err.message}: Client Address:${socket.handshake.address}`);
        });
    }

    private static handleDisconnect(socket: Socket): void {
        socket.on("disconnect", (reason) => {
            logger.info(`Client disconnected: ${socket.id}`, reason);
        });
    }
}