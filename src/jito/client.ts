import { JitoJsonRpcClient } from "jito-js-rpc";
import { config } from "../config/env";

let _client: JitoJsonRpcClient | null = null;

export function getJitoClient(): JitoJsonRpcClient {
  if (!_client) {
    _client = new JitoJsonRpcClient(config.jito.blockEngineUrl, "");
  }
  return _client;
}
