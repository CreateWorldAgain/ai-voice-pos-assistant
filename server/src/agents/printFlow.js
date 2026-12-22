import { computeTotals } from "../receipt.js";
import { checkPrinterConnection, printReceipt } from "../printer.js";

const AFFIRMATIVE = /^\s*(yes|yep|yeah|yup|sure|go ahead|print it|confirm|confirmed|ok|okay|k|do it|please do|please|correct)\b/i;
const NEGATIVE = /^\s*(no|nope|nah|cancel|don't|do not|stop|wait|hold on|not yet)\b/i;

export function isAffirmative(message) {
  return AFFIRMATIVE.test((message || "").trim());
}
export function isNegative(message) {
  return NEGATIVE.test((message || "").trim());
}

export async function prepareForPrint(receipt, printerConfig) {
  if (!receipt.lines || receipt.lines.length === 0) {
    return { ok: false, reason: "empty", message: "The receipt is empty — add at least one item before printing." };
  }
  const totals = computeTotals(receipt);
  const printerStatus = await checkPrinterConnection(printerConfig);
  const printerOnline = Boolean(printerStatus.connected || printerStatus.simulate);
  if (!printerOnline) {
    return { ok: false, reason: "printer_offline", message: "The printer isn't reachable right now." };
  }
  const itemCount = receipt.lines.reduce((n, l) => n + l.qty, 0);
  return {
    ok: true, needsConfirmation: true, totals, printerStatus,
    message: `I found ${itemCount} item${itemCount === 1 ? "" : "s"} totaling €${totals.total.toFixed(2)}. The printer is online. Would you like me to print it?`,
  };
}

export async function executeConfirmedPrint(receipt, printerConfig) {
  try {
    const result = await printReceipt(receipt, printerConfig);
    const message = result.simulated
      ? result.warning ? `Printed to simulation (${result.warning}).` : "Printed to simulation — check the server terminal."
      : "Receipt printed successfully.";
    return { ok: true, result, message };
  } catch (err) {
    return { ok: false, message: `Printing failed: ${err.message}` };
  }
}
