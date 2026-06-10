import * as dotenv from "dotenv";
import { Keypair } from "@solana/web3.js";
import fs from "fs";

dotenv.config();

// Validate required env vars
const required = [
  "SOLINFRA_GRPC_ENDPOINT",
  "SOLINFRA_API_KEY",
  "SOLINFRA_RPC_URL",
  "JITO_BLOCK_ENGINE_URL",
  "WALLET_PRIVATE_KEY",
  "GEMINI_API_KEY",
];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required env var: ${key}`);
  }
}

// Load wallet
const secretKey = JSON.parse(process.env.WALLET_PRIVATE_KEY!);
const wallet = Keypair.fromSecretKey(Uint8Array.from(secretKey));

export const config = {
  solinfra: {
    grpcEndpoint: process.env.SOLINFRA_GRPC_ENDPOINT!,
    apiKey: process.env.SOLINFRA_API_KEY!,
    rpcUrl: process.env.SOLINFRA_RPC_URL!,
  },
  jito: {
    blockEngineUrl: process.env.JITO_BLOCK_ENGINE_URL!,
  },
  wallet,
  gemini: {
    apiKey: process.env.GEMINI_API_KEY!,
  },
} as const;
