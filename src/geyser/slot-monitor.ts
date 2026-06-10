import { getGeyserClient } from "./client";
import { config } from "../config/env";
import { EventEmitter } from "events";

export class SlotMonitor extends EventEmitter {
  private currentSlot = 0n;
  private stream: any = null;
  private pingInterval: NodeJS.Timeout | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;

  async start(): Promise<void> {
    await this.connect();
  }

  private async connect(): Promise<void> {
    try {
      const client = getGeyserClient();
      this.stream = await client.subscribe();

      // Subscribe to slot updates
      this.stream.write({
        slots: { client: {} },
        commitment: 1, // CONFIRMED
        accounts: {},
        transactions: {},
        transactionsStatus: {},
        entry: {},
        blocks: {},
        blocksMeta: {},
        accountsDataSlice: [],
      });

      this.stream.on("data", (data: any) => {
        if (data.slot) {
          this.currentSlot = BigInt(data.slot.slot);
          this.reconnectAttempts = 0;
          this.emit("slot", this.currentSlot);
        }
      });

      this.stream.on("error", (err: any) => {
        console.error("gRPC stream error:", err);
        this.reconnect();
      });

      this.stream.on("end", () => {
        console.log("gRPC stream ended");
        this.reconnect();
      });

      // Keepalive ping every 10s
      this.pingInterval = setInterval(() => {
        if (this.stream) {
          this.stream.write({ ping: { id: 1 } });
        }
      }, 10_000);

      console.log("Slot monitor started");
    } catch (error) {
      console.error("Failed to connect slot monitor:", error);
      this.reconnect();
    }
  }

  private reconnect(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error("Max reconnection attempts reached");
      this.emit("error", new Error("Max reconnection attempts reached"));
      return;
    }

    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 16000);
    this.reconnectAttempts++;

    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})...`);

    setTimeout(() => {
      this.connect();
    }, delay);
  }

  getCurrentSlot(): bigint {
    return this.currentSlot;
  }

  async stop(): Promise<void> {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }
    if (this.stream) {
      this.stream.end();
    }
  }
}
