import * as anthropicClient from "./anthropicClient.js";
import * as ollamaClient from "./ollamaClient.js";

const clients = {
  anthropic: anthropicClient,
  ollama: ollamaClient,
};

const selected = (process.env.MODEL_PROVIDER || "anthropic").toLowerCase();

if (!clients[selected]) {
  throw new Error(
    `Unknown MODEL_PROVIDER "${selected}" — use "anthropic" or "ollama" in server/.env`
  );
}

export default clients[selected];
