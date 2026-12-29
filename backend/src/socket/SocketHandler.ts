import { Server, Socket } from "socket.io";
import logger from "../config/logger.js";

export class SocketHandler {

    // listening (io is the whole Socket.IO Server)
    // socket is one client's connection
    public static register(io: Server): void {
        // server: a new client connected
        io.on("connection", async (socket: Socket) => {
            logger.info(`Client connected: ${socket.id}`);

            // all devices belonging to user are in the same room.
            const userId = socket.data.userId;
            logger.info(`User ${userId} joined room user:${userId}`);
            void socket.join(`user:${userId}`);

            // how many clients are connected to the room
            const sockets = await io.in(`user:${userId}`).fetchSockets();
            logger.info(`Number of clients connected to room user:${userId}: ${sockets.length}`);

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
        socket.on("disconnect", () => {
            logger.info(`Client disconnected: ${socket.id}`);
        });
    }
}