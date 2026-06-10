export type BundleState = "submitted" | "processed" | "confirmed" | "finalized";

export interface LifecycleEntry {
  bundle_id: string;
  submitted_at: { timestamp: string; slot: number };
  processed_at: { timestamp: string; slot: number } | null;
  confirmed_at: { timestamp: string; slot: number } | null;
  finalized_at: { timestamp: string; slot: number } | null;
  latency_ms: {
    to_processed: number | null;
    to_confirmed: number | null;
    to_finalized: number | null;
  };
  tip_lamports: number;
  ai_reasoning: string;
  status: "success" | "failure";
  failure_type: string | null;
  signatures: string[];
}

export class LifecycleTracker {
  private entries: Map<string, LifecycleEntry> = new Map();

  createEntry(bundleId: string, tipLamports: number, aiReasoning: string): LifecycleEntry {
    const entry: LifecycleEntry = {
      bundle_id: bundleId,
      submitted_at: { timestamp: new Date().toISOString(), slot: 0 },
      processed_at: null,
      confirmed_at: null,
      finalized_at: null,
      latency_ms: {
        to_processed: null,
        to_confirmed: null,
        to_finalized: null,
      },
      tip_lamports: tipLamports,
      ai_reasoning: aiReasoning,
      status: "success",
      failure_type: null,
      signatures: [],
    };
    this.entries.set(bundleId, entry);
    return entry;
  }

  updateState(bundleId: string, state: BundleState, slot: number): void {
    const entry = this.entries.get(bundleId);
    if (!entry) return;

    const now = new Date().toISOString();
    const slotNum = Number(slot);

    switch (state) {
      case "submitted":
        entry.submitted_at = { timestamp: now, slot: slotNum };
        break;
      case "processed":
        entry.processed_at = { timestamp: now, slot: slotNum };
        entry.latency_ms.to_processed = this.calcLatency(
          entry.submitted_at.timestamp,
          now
        );
        break;
      case "confirmed":
        entry.confirmed_at = { timestamp: now, slot: slotNum };
        entry.latency_ms.to_confirmed = this.calcLatency(
          entry.submitted_at.timestamp,
          now
        );
        break;
      case "finalized":
        entry.finalized_at = { timestamp: now, slot: slotNum };
        entry.latency_ms.to_finalized = this.calcLatency(
          entry.submitted_at.timestamp,
          now
        );
        break;
    }
  }

  markFailure(bundleId: string, failureType: string): void {
    const entry = this.entries.get(bundleId);
    if (entry) {
      entry.status = "failure";
      entry.failure_type = failureType;
    }
  }

  getEntry(bundleId: string): LifecycleEntry | undefined {
    return this.entries.get(bundleId);
  }

  private calcLatency(start: string, end: string): number {
    return new Date(end).getTime() - new Date(start).getTime();
  }
}
