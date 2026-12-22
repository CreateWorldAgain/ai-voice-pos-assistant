import Anthropic from "@anthropic-ai/sdk";

const apiKey = process.env.ANTHROPIC_API_KEY;
const client = apiKey ? new Anthropic({ apiKey }) : null;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

function requireClient() {
  if (!client) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set in server/.env — get a key from " +
        "console.anthropic.com, add it, and restart the server. " +
        "Or set MODEL_PROVIDER=ollama in .env to run a local model instead."
    );
  }
  return client;
}

export async function chat({ system, messages, tools = [], forceToolName }) {
  const anthropic = requireClient();

  const anthropicTools = tools.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.parameters,
  }));

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 500,
    system,
    messages,
    tools: anthropicTools,
    ...(forceToolName ? { tool_choice: { type: "tool", name: forceToolName } } : {}),
  });

  const toolCalls = response.content
    .filter((b) => b.type === "tool_use")
    .map((b) => ({ id: b.id, name: b.name, input: b.input }));

  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();

  return {
    toolCalls,
    text,
    assistantMessage: { role: "assistant", content: response.content },
  };
}

export function toolResultMessage(toolCalls, results) {
  return [
    {
      role: "user",
      content: toolCalls.map((tc, i) => ({
        type: "tool_result",
        tool_use_id: tc.id,
        content: results[i],
      })),
    },
  ];
}
