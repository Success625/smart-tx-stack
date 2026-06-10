import Client from "@triton-one/yellowstone-grpc";
import { config } from "../config/env";

let _client: Client | null = null;

export function getGeyserClient(): Client {
  if (!_client) {
    _client = new Client(
      config.solinfra.grpcEndpoint,
      config.solinfra.apiKey,
      { grpcMaxDecodingMessageSize: 64 * 1024 * 1024 }
    );
  }
  return _client;
}

export async function connectGeyser(): Promise<void> {
  const client = getGeyserClient();
  await client.connect();
  const version = await client.getVersion();
  console.log("gRPC connected, version:", version);
}
