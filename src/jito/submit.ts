import { getJitoClient } from "./client";
import { VersionedTransaction } from "@solana/web3.js";

export interface BundleResult {
  bundleId: string;
  status: string;
  landedSlot?: number;
}

export async function submitBundle(
  transactions: VersionedTransaction[]
): Promise<string> {
  const jito = getJitoClient();

  // Serialize transactions to base64
  const serializedTxs = transactions.map((tx) =>
    Buffer.from(tx.serialize()).toString("base64")
  );

  const result = await jito.sendBundle([serializedTxs, { encoding: "base64" }]);

  if (result.error) {
    throw new Error(`Bundle submission failed: ${result.error.message}`);
  }

  return result.result!; // bundle ID
}

export async function getBundleStatus(
  bundleId: string
): Promise<BundleResult> {
  const jito = getJitoClient();

  const result = await jito.getInFlightBundleStatuses([[bundleId]]);

  if (result.error) {
    throw new Error(`Status check failed: ${result.error.message}`);
  }

  const statuses = result.result?.value || [];
  const status = statuses[0];

  return {
    bundleId,
    status: status?.status || "Unknown",
    landedSlot: status?.landed_slot || undefined,
  };
}

export async function pollBundleStatus(
  bundleId: string,
  maxAttempts: number = 30,
  intervalMs: number = 2000
): Promise<BundleResult> {
  for (let i = 0; i < maxAttempts; i++) {
    const result = await getBundleStatus(bundleId);

    if (result.status === "Landed" || result.status === "Failed") {
      return result;
    }

    console.log(`Bundle ${bundleId} status: ${result.status} (attempt ${i + 1})`);
    await new Promise((r) => setTimeout(r, intervalMs));
  }

  throw new Error(`Bundle status timeout after ${maxAttempts} attempts`);
}
