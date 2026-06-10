import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "../config/env";
import { TipData } from "../jito/tips";

const genAI = new GoogleGenerativeAI(config.gemini.apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

export interface TipDecision {
  tip_lamports: number;
  reasoning: string;
}

export async function decideTip(ctx: {
  currentSlot: bigint;
  slotsToNextLeader: number;
  tipData: TipData[];
}): Promise<TipDecision> {
  const prompt = `You are a Solana Jito bundle tip agent.

Current slot: ${ctx.currentSlot}
Slots until next Jito leader slot: ${ctx.slotsToNextLeader}

Recent tip floor data (lamports):
  25th percentile: ${ctx.tipData[0]?.landed_tips_25th_percentile || "N/A"}
  50th percentile: ${ctx.tipData[0]?.landed_tips_50th_percentile || "N/A"}
  75th percentile: ${ctx.tipData[0]?.landed_tips_75th_percentile || "N/A"}
  EMA 50th percentile: ${ctx.tipData[0]?.ema_landed_tips_50th_percentile || "N/A"}

Decide the optimal tip in lamports for this bundle.
- Balance cost vs landing probability
- If leader window is closing fast (< 5 slots), tip aggressively
- If network is calm, be conservative
- Minimum tip: 1000 lamports
- Maximum tip: 1000000 lamports

Respond with JSON only — no markdown, no preamble:
{"tip_lamports": <number>, "reasoning": "<one sentence>"}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  // Parse JSON (handle potential markdown code blocks)
  const jsonStr = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  const parsed = JSON.parse(jsonStr);

  // Clamp to safe range
  parsed.tip_lamports = Math.max(1000, Math.min(1_000_000, parsed.tip_lamports));

  return parsed as TipDecision;
}
