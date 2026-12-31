import { io } from "socket.io-client";
import { getToken } from "../services/token.manager.js";

export const socket = io(
  import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL,
  {
    autoConnect: false,
    // runs on every connect, so it always sends the latest token
    auth: (cb) => cb({ token: getToken() }),
  },
);