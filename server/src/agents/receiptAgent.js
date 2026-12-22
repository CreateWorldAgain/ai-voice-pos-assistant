import modelClient from "./modelClient/index.js";
import { getKnownItems, learnItem } from "../state.js";

const TOOLS = [
  {
    name: "add_line",
    description:
      "Add a new item line to the receipt. If the guest didn't give a price, omit it — a default demo price will be used and the reply should mention that.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        qty: { type: "integer", minimum: 1 },
        price: { type: "number" },
      },
      required: ["name"],
    },
  },
  {
    name: "remove_line",
    description: "Remove a line from the receipt by matching its name.",
    parameters: {
      type: "object",
      properties: { name: { type: "string" } },
      required: ["name"],
    },
  },
  {
    name: "update_line",
    description: "Change the quantity and/or price of an existing line, matched by name.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        qty: { type: "integer" },
        price: { type: "number" },
      },
      required: ["name"],
    },
  },
  {
    name: "set_customer_name",
    description: "Set the customer name shown on the receipt.",
    parameters: {
      type: "object",
      properties: { name: { type: "string" } },
      required: ["name"],
    },
  },
  {
    name: "set_discount",
    description: "Set the discount percentage applied to the receipt (0 to remove it).",
    parameters: {
      type: "object",
      properties: { percent: { type: "number" } },
      required: ["percent"],
    },
  },
  {
    name: "set_tax",
    description: "Set the tax percentage applied to the receipt.",
    parameters: {
      type: "object",
      properties: { percent: { type: "number" } },
      required: ["percent"],
    },
  },
  {
    name: "set_total_override",
    description:
      "Directly override the printed total to a specific amount, overriding the computed subtotal/tax/discount math.",
    parameters: {
      type: "object",
      properties: { amount: { type: "number" } },
      required: ["amount"],
    },
  },
  {
    name: "clear_total_override",
    description: "Remove a manual total override, going back to the computed total.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "set_note",
    description: "Set a custom note or thank-you message on the receipt.",
    parameters: {
      type: "object",
      properties: { text: { type: "string" } },
      required: ["text"],
    },
  },
  {
    name: "set_promo_message",
    description: "Set the promotional printer message shown on the receipt.",
    parameters: {
      type: "object",
      properties: { text: { type: "string" } },
      required: ["text"],
    },
  },
  {
    name: "request_print",
    description:
      "Call this when the guest clearly asks to print or send the receipt to the printer, AND the printer is connected. Never call this if the printer is not connected — ask them to connect it instead.",
    parameters: { type: "object", properties: {} },
  },
];

function findLineIndex(lines, name) {
  const needle = name.trim().toLowerCase();
  return lines.findIndex((l) => l.name.toLowerCase().includes(needle));
}

function applyAddLine(receipt, { name, qty, price }, defaultPrice) {
  const quantity = qty && qty > 0 ? qty : 1;
  const finalPrice = typeof price === "number" ? price : defaultPrice;
  const usedDefault = typeof price !== "number";
  receipt.lines.push({
    id: `l-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    qty: quantity,
    price: finalPrice,
  });
  // Learn this item for future voice recognition
  learnItem(name, finalPrice);
  return usedDefault
    ? `Added ${quantity} x ${name} at a demo price of €${finalPrice.toFixed(2)}.`
    : `Added ${quantity} x ${name}.`;
}

function applyRemoveLine(receipt, { name }) {
  const idx = findLineIndex(receipt.lines, name);
  if (idx === -1) return `Couldn't find a line matching "${name}".`;
  const [removed] = receipt.lines.splice(idx, 1);
  return `Removed ${removed.name}.`;
}

function applyUpdateLine(receipt, { name, qty, price }) {
  const idx = findLineIndex(receipt.lines, name);
  if (idx === -1) return `Couldn't find a line matching "${name}".`;
  if (typeof qty === "number") receipt.lines[idx].qty = qty;
  if (typeof price === "number") receipt.lines[idx].price = price;
  return `Updated ${receipt.lines[idx].name}.`;
}

// Pre-parse common patterns that llama3.1 struggles with as tool calls
function preProcess(message, workingReceipt, defaultLinePrice) {
  const m = message.trim();
  const ml = m.toLowerCase();
  const calls = [];

  // If the message is about editing/changing/removing existing items,
  // skip item-adding pre-processing and let the LLM handle it
  const EDIT_INTENT = /^(change|update|modify|set|edit|remove|delete|increase|decrease|discount|tax|total|customer|note|promo|with|at\s+\d|add\s+\d+%|apply)/i;
  const skipItemAdding = EDIT_INTENT.test(ml.trim());

  // Handle discount phrases like "at 20% discount", "with 10% off", "apply 15% discount"
  const discountMatch = ml.match(/(\d+)\s*%\s*(?:discount|off|reduction)/i)
    || ml.match(/(?:at|with|apply)\s+(\d+)\s*%/i);
  if (discountMatch) {
    const pct = parseInt(discountMatch[1]);
    if (pct >= 0 && pct <= 100) {
      calls.push(() => {
        workingReceipt.discountPercent = pct;
        return pct === 0 ? "Discount removed." : `Discount set to ${pct}%.`;
      });
      return calls;
    }
  }

  const WORD_NUMS = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10 };

  // Build item map: hardcoded defaults + learned items (learned take precedence)
  const BUILTIN = {
    "flat white": { name: "Flat White", price: null },
    cappuccino: { name: "Cappuccino", price: null },
    coffee: { name: "Coffee", price: null },
    espresso: { name: "Espresso", price: null },
    latte: { name: "Latte", price: null },
    americano: { name: "Americano", price: null },
    croissant: { name: "Croissant", price: null },
    sandwich: { name: "Sandwich", price: null },
    cake: { name: "Cake", price: null },
    tea: { name: "Tea", price: null },
    water: { name: "Water", price: null },
    juice: { name: "Juice", price: null },
    beer: { name: "Beer", price: null },
    wine: { name: "Wine", price: null },
  };

  // Merge learned items — these override builtins and add new ones
  const learned = getKnownItems();
  const ITEMS = { ...BUILTIN };
  for (const [key, val] of Object.entries(learned)) {
    ITEMS[key] = val; // { name, price }
  }

  // Extract name
  const nameMatch = ml.match(/(?:my name is|i am|call me|name[:\s]+)\s+([a-zÀ-ÿ]+)/i);
  if (nameMatch) {
    const name = nameMatch[1].charAt(0).toUpperCase() + nameMatch[1].slice(1);
    calls.push(() => { workingReceipt.customerName = name; return `Customer name set to ${name}.`; });
  }

  // Extract all item mentions — only when message is not an edit/change command
  if (!skipItemAdding) {
  const itemKeys = Object.keys(ITEMS).sort((a, b) => b.length - a.length);
  const usedRanges = [];

  for (const key of itemKeys) {
    let searchFrom = 0;
    while (true) {
      const idx = ml.indexOf(key, searchFrom);
      if (idx === -1) break;
      searchFrom = idx + 1;

      // Check not already covered by a longer match
      const overlaps = usedRanges.some(([s, e]) => idx < e && idx + key.length > s);
      if (overlaps) continue;
      usedRanges.push([idx, idx + key.length]);

      // Look for quantity before the item
      const before = ml.slice(Math.max(0, idx - 12), idx).trim();
      let qty = 1;
      const numMatch = before.match(/(\d+)\s*$/) ||
                       before.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\s*$/i);
      if (numMatch) {
        qty = parseInt(numMatch[1]) || WORD_NUMS[numMatch[1]?.toLowerCase()] || 1;
      }

      const item = ITEMS[key];
      const itemName = item.name || key;
      const itemPrice = item.price || null;

      calls.push(() => applyAddLine(
        workingReceipt,
        { name: itemName, qty, ...(itemPrice ? { price: itemPrice } : {}) },
        defaultLinePrice
      ));
    }
  }
  } // end if (!skipItemAdding)

  return calls;
}

export async function runReceiptAgent({
  message,
  history = [],
  receipt,
  printerConnected = false,
  defaultLinePrice = 3.0,
}) {
  const workingReceipt = {
    ...receipt,
    lines: receipt.lines.map((l) => ({ ...l })),
  };

  // Pre-process obvious patterns locally before hitting the LLM
  const preCalls = preProcess(message, workingReceipt, defaultLinePrice);
  if (preCalls.length > 0) {
    const results = preCalls.map(fn => fn());
    return {
      reply: results.join(" "),
      receipt: workingReceipt,
      action: null,
      history: [...history, { role: "user", content: message }, { role: "assistant", content: results.join(" ") }],
    };
  }

  const messages = [...history, { role: "user", content: message }];
  let action = null;

  for (let turn = 0; turn < 4; turn++) {
    const receiptSummary = [
      `Customer: ${workingReceipt.customerName}`,
      `Lines: ${workingReceipt.lines.map(l => `${l.qty}x ${l.name} €${l.price}`).join(", ") || "(empty)"}`,
      workingReceipt.discountPercent ? `Discount: ${workingReceipt.discountPercent}%` : null,
      `Tax: ${workingReceipt.taxRatePercent}%`,
      workingReceipt.totalOverride != null ? `Total override: €${workingReceipt.totalOverride}` : null,
      workingReceipt.note ? `Note: ${workingReceipt.note}` : null,
    ].filter(Boolean).join(" | ");

    const { toolCalls, text, assistantMessage } = await modelClient.chat({
      system: `Receipt editor. Call tools to update the receipt. After calling tools, reply with ONE short sentence only — no JSON, no lists.

Receipt now: ${receiptSummary}
Printer: ${printerConnected ? "yes" : "no"}

Tool rules:
- "my name is X" / "I am X" / "call me X" → set_customer_name
- "want coffee/cappuccino/etc" → add_line
- If request has name + order → call set_customer_name first, then add_line
- "remove discount" → set_discount percent=0
- Only call request_print when printer is yes and user says print`,
      messages,
      tools: TOOLS,
    });

    messages.push(assistantMessage);

    if (toolCalls.length === 0) {
      let cleanReply = text || "";
      cleanReply = cleanReply
        .replace(/\{[^}]*"name"[^}]*\}/gs, "")
        .replace(/Customer:.*$/ms, "")
        .replace(/Receipt:.*$/ms, "")
        .replace(/Lines:.*$/ms, "")
        .trim();
      if (!cleanReply || cleanReply.length < 5) {
        cleanReply = "I can add items, change prices, apply discounts, update the customer name, or print. What would you like?";
      }
      return {
        reply: cleanReply,
        receipt: workingReceipt,
        action,
        history: messages,
      };
    }

    const results = [];
    for (const call of toolCalls) {
      let resultText;
      switch (call.name) {
        case "add_line":
          resultText = applyAddLine(workingReceipt, call.input, defaultLinePrice);
          break;
        case "remove_line":
          resultText = applyRemoveLine(workingReceipt, call.input);
          break;
        case "update_line":
          resultText = applyUpdateLine(workingReceipt, call.input);
          break;
        case "set_customer_name":
          workingReceipt.customerName = call.input.name;
          resultText = `Customer name set to ${call.input.name}.`;
          break;
        case "set_discount":
          workingReceipt.discountPercent = call.input.percent;
          resultText = `Discount set to ${call.input.percent}%.`;
          break;
        case "set_tax":
          workingReceipt.taxRatePercent = call.input.percent;
          resultText = `Tax set to ${call.input.percent}%.`;
          break;
        case "set_total_override":
          workingReceipt.totalOverride = call.input.amount;
          resultText = `Total overridden to €${call.input.amount.toFixed(2)}.`;
          break;
        case "clear_total_override":
          workingReceipt.totalOverride = null;
          resultText = "Total override cleared.";
          break;
        case "set_note":
          workingReceipt.note = call.input.text;
          resultText = "Note updated.";
          break;
        case "set_promo_message":
          workingReceipt.promoMessage = call.input.text;
          resultText = "Promo message updated.";
          break;
        case "request_print":
          action = "print";
          resultText = "Print requested.";
          break;
        default:
          resultText = `Unknown tool "${call.name}".`;
      }
      results.push(resultText);
    }

    messages.push(...modelClient.toolResultMessage(toolCalls, results));

    // request_print's reply is always overwritten by printFlow.js's
    // deterministic confirmation message (see routes/api.js), so there's
    // no point spending a second LLM round-trip just to generate text
    // that gets thrown away. Return immediately — cuts print latency
    // roughly in half.
    if (action === "print") {
      return {
        reply: results.join(" "),
        receipt: workingReceipt,
        action,
        history: messages,
      };
    }
  }

  return {
    reply: "Sorry, I got stuck on that one — could you rephrase?",
    receipt: workingReceipt,
    action,
    history: messages,
  };
}
