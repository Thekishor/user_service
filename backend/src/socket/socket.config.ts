import { Server } from "socket.io";

interface ClientToServerEvents { }

interface ServerToClientEvents {
    "users:changed": () => void;
    "password:changed": () => void;
    "logout:all": () => void;
    "password:reset": () => void;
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