import { Connection } from "@solana/web3.js";
import { config } from "./config/env";
import { connectGeyser } from "./geyser/client";
import { SlotMonitor } from "./geyser/slot-monitor";
import { fetchTipFloor } from "./jito/tips";
import { buildBundle } from "./jito/bundle";
import { submitBundle, pollBundleStatus } from "./jito/submit";
import { decideTip } from "./ai/tip-agent";
import { LifecycleTracker } from "./lifecycle/tracker";
import { appendLog } from "./lifecycle/logger";
import { classifyFailure, injectFailure } from "./retry/handler";

const connection = new Connection(config.solinfra.rpcUrl, "confirmed");

async function runBundle(
  monitor: SlotMonitor,
  tracker: LifecycleTracker,
  injectFailureType?: string
): Promise<void> {
  console.log("\n--- Starting new bundle run ---");

  try {
    const currentSlot = monitor.getCurrentSlot();
    console.log(`Current slot: ${currentSlot}`);

    const tipData = await fetchTipFloor();

    const tipDecision = await decideTip({
      currentSlot,
      slotsToNextLeader: 10,
      tipData,
    });
    console.log(`AI decided tip: ${tipDecision.tip_lamports} lamports`);
    console.log(`Reasoning: ${tipDecision.reasoning}`);

    if (injectFailureType) {
      await injectFailure(injectFailureType as any);
    }

    const txs = await buildBundle(
      connection,
      config.wallet,
      tipDecision.tip_lamports
    );

    const bundleId = await submitBundle(txs);
    console.log(`Bundle submitted: ${bundleId}`);

    const entry = tracker.createEntry(
      bundleId,
      tipDecision.tip_lamports,
      tipDecision.reasoning
    );
    tracker.updateState(bundleId, "submitted", Number(currentSlot));

    const result = await pollBundleStatus(bundleId);
    console.log(`Bundle status: ${result.status}`);

    if (result.status === "Landed") {
      tracker.updateState(bundleId, "processed", result.landedSlot || 0);
      tracker.updateState(bundleId, "confirmed", result.landedSlot || 0);
      tracker.updateState(bundleId, "finalized", result.landedSlot || 0);
    } else {
      tracker.markFailure(bundleId, "bundle_not_landed");
    }

    appendLog(entry);
    console.log("Bundle run completed");
  } catch (error) {
    console.error("Bundle run failed:", error);

    const failureType = classifyFailure(error);
    console.log(`Classified failure: ${failureType}`);

    const entry = tracker.createEntry("failed-" + Date.now(), 0, "");
    tracker.markFailure(entry.bundle_id, failureType);
    appendLog(entry);
  }
}

async function main(): Promise<void> {
  console.log("Smart Transaction Stack starting...");

  await connectGeyser();
  const monitor = new SlotMonitor();
  await monitor.start();

  const tracker = new LifecycleTracker();

  const args = process.argv.slice(2);
  const failureArg = args.find((a) => a.startsWith("--inject-failure="));
  const failureType = failureArg?.split("=")[1];

  for (let i = 0; i < 10; i++) {
    console.log(`\n=== Run ${i + 1}/10 ===`);

    let inject: string | undefined;
    if (i === 8) inject = "expired_blockhash";
    if (i === 9) inject = "compute_exceeded";

    await runBundle(monitor, tracker, inject || failureType);

    if (i < 9) {
      console.log("Waiting 2s before next run...");
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  await monitor.stop();
  console.log("\nAll runs completed. Check logs/lifecycle.jsonl");
}

main().catch(console.error);
