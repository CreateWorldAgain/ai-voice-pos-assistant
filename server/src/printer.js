import { printer as ThermalPrinter, types as PrinterTypes } from "node-thermal-printer";
import { buildReceiptLines, computeTotals } from "./receipt.js";
import net from "net";

function buildClient(config) {
  let iface;
  if (config.connectionType === "usb") {
    iface = config.usbDevice || "/dev/usb/lp0";
  } else if (config.connectionType === "bluetooth") {
    iface = config.btDevice || "/dev/rfcomm0";
  } else {
    iface = `tcp://${config.ip}:${config.port}`;
  }
  return new ThermalPrinter({
    type: PrinterTypes.EPSON,
    interface: iface,
    removeSpecialCharacters: false,
    lineCharacter: "-",
    timeout: 5000,
  });
}

// Build ESC/POS QR code command bytes for a given text
function buildQRCommand(text) {
  const GS = "\x1D";
  const data = Buffer.from(text, "utf-8");
  const len = data.length + 3;
  const pL = len & 0xff;
  const pH = (len >> 8) & 0xff;
  return Buffer.concat([
    // Set QR model 2
    Buffer.from(`${GS}(k\x04\x001A2\x00`, "binary"),
    // Set size (module=6)
    Buffer.from(`${GS}(k\x03\x001C\x06\x00`, "binary"),
    // Set error correction M
    Buffer.from(`${GS}(k\x03\x001E1\x00`, "binary"),
    // Store data
    Buffer.from([0x1d, 0x28, 0x6b, pL, pH, 0x31, 0x50, 0x30]),
    data,
    // Print
    Buffer.from(`${GS}(k\x03\x001Q0`, "binary"),
  ]);
}

// Send raw ESC/POS text lines directly over TCP
function sendRawLines(ip, port, lines, qrText) {
  return new Promise((resolve, reject) => {
    const ESC = "\x1B", GS = "\x1D";
    const parts = [
      Buffer.from(ESC + "@"),        // reset
      Buffer.from(ESC + "a\x00"),    // left align
    ];

    lines.forEach(l => parts.push(Buffer.from(l + "\n", "utf-8")));

    if (qrText) {
      parts.push(Buffer.from("\n"));
      parts.push(Buffer.from(ESC + "a\x01")); // center
      parts.push(buildQRCommand(qrText));
      parts.push(Buffer.from("\n\n"));
    }

    parts.push(Buffer.from(GS + "V\x42\x00")); // cut

    const body = Buffer.concat(parts);
    const socket = new net.Socket();
    socket.setTimeout(5000);
    socket.connect(port, ip, () => {
      socket.write(body, () => { socket.end(); resolve(); });
    });
    socket.on("error", reject);
    socket.on("timeout", () => { socket.destroy(); reject(new Error("timeout")); });
  });
}

export async function checkPrinterConnection(config) {
  if (config.simulate) return { connected: false, simulate: true };
  try {
    const client = buildClient(config);
    const connected = await client.isPrinterConnected();
    return { connected: Boolean(connected), simulate: false };
  } catch (err) {
    return { connected: false, simulate: false, error: err.message };
  }
}

export async function printReceipt(receipt, config) {
  // Use the same buildReceiptLines for both simulate and real print
  // so output is always identical
  const lines = buildReceiptLines(receipt);

  if (config.simulate) {
    console.log("\n[SIMULATED PRINT]\n" + lines.join("\n") + "\n");
    return { simulated: true, lines };
  }

  try {
    // For network printers send raw text lines directly
    if (config.connectionType === "network" || !config.connectionType) {
      await sendRawLines(config.ip, config.port, lines, receipt.qrText);
      return { simulated: false, lines };
    }

    // For USB/Bluetooth use node-thermal-printer
    const client = buildClient(config);
    const connected = await client.isPrinterConnected();
    if (!connected) {
      console.log("\n[PRINTER UNREACHABLE — simulation]\n" + lines.join("\n") + "\n");
      return { simulated: true, lines, warning: `Could not reach printer (${config.connectionType})` };
    }

    client.alignLeft();
    lines.forEach(l => client.println(l));
    if (receipt.qrText) {
      client.alignCenter();
      client.printQR(receipt.qrText, { cellSize: 5, correction: "M", model: 2 });
    }
    client.cut();
    await client.execute();
    return { simulated: false, lines };
  } catch (err) {
    console.log("\n[PRINT ERROR — simulation]\n" + lines.join("\n") + "\n");
    return { simulated: true, lines, warning: err.message };
  }
}
