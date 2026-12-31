import { Server } from "socket.io";
import type { ProfileUpdatedPayload } from "../types/express.d.ts";

interface ClientToServerEvents { }

interface ServerToClientEvents {
    "users:changed": () => void;
    "password:changed": () => void;
    "logout:all": () => void;
    "password:reset": () => void;
    "notes:changed": () => void;
    "profile:updated": (user: ProfileUpdatedPayload) => void;
}

interface SocketData {
    userId: string;
    role: "admin" | "user";
    jti: string;
}

export type AppServer = Server<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
>;