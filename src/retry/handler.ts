export type FailureType =
  | "expired_blockhash"
  | "fee_too_low"
  | "compute_exceeded"
  | "bundle_failure"
  | "unknown";

export function classifyFailure(error: any): FailureType {
  const msg = error?.message || JSON.stringify(error);

  if (
    msg.includes("BlockhashNotFound") ||
    msg.includes("blockhash") ||
    msg.includes("expired")
  ) {
    return "expired_blockhash";
  }

  if (msg.includes("InsufficientFunds") || msg.includes("fee")) {
    return "fee_too_low";
  }

  if (
    msg.includes("ComputationalBudgetExceeded") ||
    msg.includes("compute")
  ) {
    return "compute_exceeded";
  }

  if (msg.includes("bundle") || msg.includes("Bundle")) {
    return "bundle_failure";
  }

  return "unknown";
}

export async function injectFailure(type: FailureType): Promise<void> {
  if (type === "expired_blockhash") {
    console.log("Injecting expired blockhash failure (waiting 80s)...");
    await new Promise((r) => setTimeout(r, 80_000));
  }
}
