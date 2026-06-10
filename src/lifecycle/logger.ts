import fs from "fs";
import path from "path";
import { LifecycleEntry } from "./tracker";

const LOG_DIR = path.join(process.cwd(), "logs");
const LOG_FILE = path.join(LOG_DIR, "lifecycle.jsonl");
const MAX_SIZE_MB = 10;

export function ensureLogDir(): void {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

export function appendLog(entry: LifecycleEntry): void {
  ensureLogDir();

  // Rotate if needed
  if (fs.existsSync(LOG_FILE)) {
    const stats = fs.statSync(LOG_FILE);
    if (stats.size > MAX_SIZE_MB * 1024 * 1024) {
      const rotated = LOG_FILE.replace(".jsonl", `_${Date.now()}.jsonl`);
      fs.renameSync(LOG_FILE, rotated);
    }
  }

  fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + "\n");
}

export function readLogs(): LifecycleEntry[] {
  ensureLogDir();

  if (!fs.existsSync(LOG_FILE)) {
    return [];
  }

  const content = fs.readFileSync(LOG_FILE, "utf-8");
  return content
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));
}
