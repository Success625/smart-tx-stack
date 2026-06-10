export interface TipData {
  time: string;
  landed_tips_25th_percentile: number;
  landed_tips_50th_percentile: number;
  landed_tips_75th_percentile: number;
  ema_landed_tips_50th_percentile: number;
}

let _cache: TipData[] | null = null;
let _lastFetch = 0;
const CACHE_TTL_MS = 30_000;

export async function fetchTipFloor(): Promise<TipData[]> {
  const now = Date.now();
  if (_cache && now - _lastFetch < CACHE_TTL_MS) {
    return _cache;
  }

  const res = await fetch("https://bundles.jito.labs.io/api/v1/bundles/tip_floor");
  if (!res.ok) {
    throw new Error(`Failed to fetch tip floor: ${res.statusText}`);
  }

  const data = await res.json();
  _cache = data as TipData[];
  _lastFetch = now;
  return _cache;
}
