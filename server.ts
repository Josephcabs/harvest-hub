import express, { type Request, type Response } from "express";
import http from "http";
import { Server, type Socket } from "socket.io";
import next from "next";
import dotenv from "dotenv";

dotenv.config(); // Load environment variables

// Next.js setup
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

// Express setup
const expressApp = express();

// Create HTTP server and attach Express
const httpServer = http.createServer(expressApp);

// WebSocket server setup (attach to HTTP server)
const io = new Server(httpServer, {
  cors: {
    origin:
      process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_SERVER_URL
        : "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

// WebSocket connection handling
io.on("connection", (socket: Socket) => {
  socket.on("join", (userId: string) => {
    socket.join(userId);
  });

  socket.on("message", (message: { receiver_id?: string; [key: string]: unknown }) => {
    const { receiver_id } = message;
    if (receiver_id) {
      io.to(receiver_id).emit("message", message);
    }
    socket.emit("message", message);
  });

  socket.on("claim_created", (data: { claimId: string; listingId: string; ownerId: string }) => {
    // Notify the listing owner about the new claim
    io.to(data.ownerId).emit("claim_created", {
      claimId: data.claimId,
      listingId: data.listingId,
    });
  });

  socket.on("disconnect", () => {});
});

// Next.js custom request handler
app
  .prepare()
  .then(() => {
    // Forward all requests to Next.js
    expressApp.all("*", (req: Request, res: Response) => {
      return handle(req, res);
    });

    const PORT = process.env.PORT || 3000;
    httpServer.listen(PORT, () => {
      console.log(`WebSocket and Next.js server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Error preparing Next.js app:", err);
    process.exit(1);
  });

