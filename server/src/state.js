import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  defaultTemplate,
  defaultPrinterConfig,
  defaultSettings,
} from "./defaults.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "state.json");

function freshReceiptFromTemplate(template) {
  return {
    ...template,
    lines: [],  // always start empty — reset clears the order
    discountPercent: 0,
    totalOverride: null,
    customerName: template.customerName || "Guest",
    receiptNumber: `${template.receiptNumberPrefix}-${Math.floor(
      1000 + Math.random() * 9000
    )}`,
    createdAt: new Date().toISOString(),
  };
}

function load() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    const seed = {
      template: defaultTemplate,
      printerConfig: defaultPrinterConfig,
      settings: defaultSettings,
      currentReceipt: freshReceiptFromTemplate(defaultTemplate),
    };
    persist(seed);
    return seed;
  }
}

function persist(data) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

let state = load();

export function getState() {
  return state;
}

export function getReceipt() {
  return state.currentReceipt;
}

export function saveReceipt(receipt) {
  state.currentReceipt = receipt;
  persist(state);
  return receipt;
}

export function resetReceipt() {
  state.currentReceipt = freshReceiptFromTemplate(state.template);
  persist(state);
  return state.currentReceipt;
}

export function getTemplate() {
  return state.template;
}

// Fields from the template that should be reflected live on the current receipt
const RECEIPT_HEADER_FIELDS = [
  "businessName", "tagline", "printerModel", "printerBenefit",
  "promoMessage", "note", "qrText",
  "discountPercent", "taxRatePercent",
];

export function saveTemplate(partial) {
  state.template = { ...state.template, ...partial };
  // Sync header fields to the current receipt immediately
  const headerPatch = {};
  for (const key of RECEIPT_HEADER_FIELDS) {
    if (key in partial) headerPatch[key] = partial[key];
  }
  if (Object.keys(headerPatch).length > 0) {
    state.currentReceipt = { ...state.currentReceipt, ...headerPatch };
  }
  persist(state);
  return state.template;
}

export function getPrinterConfig() {
  return state.printerConfig;
}

export function savePrinterConfig(partial) {
  state.printerConfig = { ...state.printerConfig, ...partial };
  persist(state);
  return state.printerConfig;
}

export function getSettings() {
  return state.settings;
}

export function saveSettings(partial) {
  state.settings = { ...state.settings, ...partial };
  persist(state);
  return state.settings;
}

// ── Known items vocabulary ───────────────────────────────────────────────────
// Learned from items successfully added to receipts. Used by the pre-processor
// so voice recognition improves automatically as new items are used.

export function getKnownItems() {
  return state.knownItems || {};
}

export function learnItem(name, price) {
  if (!name || typeof name !== "string") return;
  const key = name.trim().toLowerCase();
  if (!state.knownItems) state.knownItems = {};
  // Only update if new or price changed
  if (state.knownItems[key]?.price !== price || !state.knownItems[key]) {
    state.knownItems[key] = { name: name.trim(), price };
    persist(state);
  }
}

export function forgetItem(name) {
  const key = name.trim().toLowerCase();
  if (state.knownItems?.[key]) {
    delete state.knownItems[key];
    persist(state);
  }
}

// ── Pending print confirmation (in-memory, not persisted) ───────────────────
export function getPendingConfirmation() { return state.pendingConfirmation || null; }
export function setPendingConfirmation(data) { state.pendingConfirmation = data; }
export function clearPendingConfirmation() { state.pendingConfirmation = null; }
