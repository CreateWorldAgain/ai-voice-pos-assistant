// Everything here is editable later from the Management page — these are
// just the starting values the demo seeds itself with on first run.

export const defaultTemplate = {
  businessName: "Corner Cafe Demo",
  tagline: "✨ NEW Printer — WOW Experience!",
  receiptNumberPrefix: "DEMO",
  customerName: "Guest",
  lines: [
    { id: "l1", name: "Cappuccino", qty: 1, price: 3.6 },
    { id: "l2", name: "Croissant", qty: 1, price: 2.6 },
  ],
  discountPercent: 0,
  taxRatePercent: 19,
  totalOverride: null,
  note: "Thank you for visiting!",
  promoMessage: "Prints faster, lasts longer — ask us about upgrading.",
  printerModel: "Citizen CT-S851III",
  printerBenefit:
    "High-speed, ultra-quiet printing built for busy counters — up to 350mm/sec.",
  qrText: "https://www.citizen-systems.com",
};

export const defaultPrinterConfig = {
  ip: process.env.PRINTER_IP || "192.168.1.50",
  port: Number(process.env.PRINTER_PORT || 9100),
  simulate: (process.env.SIMULATE_PRINTER || "true").toLowerCase() !== "false",
  connectionType: "network", // network | bluetooth | usb (bluetooth/usb are simulated in this demo)
};

export const defaultSettings = {
  welcomeMessage:
    "Tap the mic and tell me what to change on the receipt.",
  voiceExamples: [
    "Add one espresso for 2.50",
    "Add two cappuccinos",
    "Remove the croissant",
    "Change quantity of cappuccino to 3",
    "Set customer name to Maria",
    "Add a 10% discount",
    "Change tax to 7%",
    "Set total to 15",
    "Clear the total override",
    "Add a note: thanks for your visit",
    "Change the promo message",
    "Print the receipt",
  ],
  printSuccessTemplate:
    "Receipt printed successfully with the {printerModel}. Fast, reliable, and ready for AI-powered business experiences.",
  defaultLinePrice: 3.0,
};
