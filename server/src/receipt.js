const WIDTH = 48;

export function computeTotals(receipt) {
  const subtotal = receipt.lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  const discountAmount = Math.round(subtotal * (receipt.discountPercent / 100) * 100) / 100;
  const taxable = subtotal - discountAmount;
  const taxAmount = Math.round(taxable * (receipt.taxRatePercent / 100) * 100) / 100;
  const computedTotal = Math.round((taxable + taxAmount) * 100) / 100;
  const total = receipt.totalOverride ?? computedTotal;
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount,
    taxAmount,
    computedTotal,
    total: Math.round(total * 100) / 100,
    isOverridden: receipt.totalOverride !== null && receipt.totalOverride !== undefined,
  };
}

// Safe money format: "4.28 EUR" -> "4,28 EUR" — avoids special char issues
function money(amount) {
  const n = Math.abs(amount).toFixed(2).replace(".", ",");
  return `${amount < 0 ? "-" : ""}${n} EUR`;
}

function centered(text, width = WIDTH) {
  const t = text.slice(0, width);
  const pad = Math.max(0, Math.floor((width - t.length) / 2));
  return " ".repeat(pad) + t;
}

function twoColumn(left, right, width = WIDTH) {
  // If combined length exceeds width, truncate left and keep right aligned
  const maxLeft = width - right.length - 1;
  const l = left.length > maxLeft ? left.slice(0, maxLeft - 1) + "." : left;
  const space = Math.max(1, width - l.length - right.length);
  return l + " ".repeat(space) + right;
}

function divider(char = "-") {
  return char.repeat(WIDTH);
}

export function buildReceiptLines(receipt) {
  const totals = computeTotals(receipt);
  const taxRate = receipt.taxRatePercent / 100;
  const lines = [];

  // ── Header ──────────────────────────────────────────────
  lines.push(divider("="));
  lines.push(centered(receipt.businessName.toUpperCase()));
  if (receipt.tagline) {
    lines.push(centered(receipt.tagline));
  }
  lines.push(divider("="));
  lines.push("");
  lines.push(`Receipt : ${receipt.receiptNumber}`);
  lines.push(`Date    : ${new Date(receipt.createdAt).toLocaleString("de-DE")}`);
  lines.push(`Customer: ${receipt.customerName}`);
  lines.push("");
  lines.push(divider());

  // ── Items (gross prices, European standard) ─────────────
  receipt.lines.forEach((l) => {
    const grossUnit  = Math.round(l.price * (1 + taxRate) * 100) / 100;
    const grossTotal = Math.round(l.qty * grossUnit * 100) / 100;
    if (l.qty > 1) {
      lines.push(`${l.qty} x ${l.name}`);
      lines.push(twoColumn(`  @ ${money(grossUnit)} each`, money(grossTotal)));
    } else {
      lines.push(twoColumn(l.name, money(grossTotal)));
    }
  });

  lines.push(divider());

  // ── Totals (European: net + VAT + gross) ─────────────────
  if (receipt.discountPercent > 0) {
    lines.push(twoColumn(`Discount ${receipt.discountPercent}%`, `-${money(totals.discountAmount)}`));
  }
  lines.push(twoColumn("Net", money(totals.subtotal - totals.discountAmount)));
  lines.push(twoColumn(`VAT ${receipt.taxRatePercent}%`, money(totals.taxAmount)));
  lines.push(divider("-"));
  lines.push(twoColumn("TOTAL incl. VAT", money(totals.total)));
  lines.push(divider("="));

  // ── Footer ───────────────────────────────────────────────
  if (receipt.note) {
    lines.push("");
    lines.push(centered(receipt.note));
  }

  if (receipt.promoMessage) {
    lines.push("");
    lines.push(centered(`-- ${receipt.printerModel} --`));
    lines.push(centered(receipt.promoMessage));
  }

  lines.push("");
  lines.push(centered("Thank you! Come back soon."));
  lines.push(divider("="));
  lines.push("");

  return lines;
}

export { WIDTH };
