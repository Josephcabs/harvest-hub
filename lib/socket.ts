import { io, Socket } from "socket.io-client";

const SOCKET_URL =
  typeof window !== "undefined"
    ? process.env.NODE_ENV === "production"
      ? process.env.NEXT_PUBLIC_SERVER_URL || window.location.origin
      : "http://localhost:3000"
    : "";

let socket: Socket | undefined;

// Socket.io singleton
export function getSocket(): Socket {
  if (typeof window === "undefined") {
    throw new Error("Socket can only be used in browser environment");
  }

  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ["websocket"],
    });
  }

  return socket;
}

