const BASE_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL || "llama3.1";

export async function chat({ system, messages, tools = [], forceToolName }) {
  const openaiMessages = [{ role: "system", content: system }, ...messages];

  const openaiTools = tools.map((t) => ({
    type: "function",
    function: { name: t.name, description: t.description, parameters: t.parameters },
  }));

  const body = {
    model: MODEL,
    messages: openaiMessages,
    tools: openaiTools,
    stream: false,
  };
  if (forceToolName) {
    body.tool_choice = { type: "function", function: { name: forceToolName } };
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw new Error(
      `Could not reach Ollama at ${BASE_URL} — is "ollama serve" running? (${err.message})`
    );
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Ollama returned ${res.status}. Is the model "${MODEL}" pulled? Try: ollama pull ${MODEL}. ${errText}`
    );
  }

  const data = await res.json();
  const message = data.choices?.[0]?.message;
  if (!message) throw new Error("Ollama returned an unexpected response shape.");

  const toolCalls = (message.tool_calls || []).map((tc, i) => ({
    id: tc.id || `call_${i}`,
    name: tc.function.name,
    input: parseArgs(tc.function.arguments),
  }));

  return {
    toolCalls,
    text: (message.content || "").trim(),
    assistantMessage: {
      role: "assistant",
      content: message.content || null,
      tool_calls: message.tool_calls,
    },
  };
}

export function toolResultMessage(toolCalls, results) {
  return toolCalls.map((tc, i) => ({
    role: "tool",
    tool_call_id: tc.id,
    content: results[i],
  }));
}

function parseArgs(args) {
  if (typeof args !== "string") return args || {};
  try {
    return JSON.parse(args);
  } catch {
    return {};
  }
}
