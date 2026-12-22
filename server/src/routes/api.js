import { Router } from "express";
import { runReceiptAgent } from "../agents/receiptAgent.js";
import { prepareForPrint, executeConfirmedPrint, isAffirmative, isNegative } from "../agents/printFlow.js";
import { printReceipt, checkPrinterConnection } from "../printer.js";
import { computeTotals } from "../receipt.js";
import {
  getState,
  getReceipt,
  saveReceipt,
  resetReceipt,
  getTemplate,
  saveTemplate,
  getPrinterConfig,
  savePrinterConfig,
  getSettings,
  saveSettings,
  getKnownItems,
  getPendingConfirmation,
  setPendingConfirmation,
  clearPendingConfirmation,
  learnItem,
  forgetItem,
} from "../state.js";

const router = Router();

function withTotals(receipt) {
  return { ...receipt, totals: computeTotals(receipt) };
}

router.get("/state", (req, res) => {
  const { template, printerConfig, settings, currentReceipt } = getState();
  res.json({
    receipt: withTotals(currentReceipt),
    template,
    printerConfig,
    settings,
  });
});

router.put("/receipt", (req, res) => {
  const receipt = req.body.receipt;
  if (!receipt) return res.status(400).json({ error: "Missing receipt." });
  const saved = saveReceipt(receipt);
  res.json({ receipt: withTotals(saved) });
});

router.post("/receipt/reset", (req, res) => {
  const receipt = resetReceipt();
  res.json({ receipt: withTotals(receipt) });
});

router.post("/agent", async (req, res) => {
  const { message, history, printerConnected } = req.body;
  if (!message || !message.trim()) {
    return res.status(400).json({ error: "Missing message." });
  }
  const trimmed = message.trim();
  try {
    // ── Deterministic confirmation gate ──────────────────────────────────
    const pending = getPendingConfirmation();
    if (pending) {
      if (isAffirmative(trimmed)) {
        clearPendingConfirmation();
        const outcome = await executeConfirmedPrint(getReceipt(), getPrinterConfig());
        return res.json({
          reply: outcome.message,
          receipt: withTotals(getReceipt()),
          action: "print_done",
          printResult: outcome.result || null,
          history: [...(history || []),
            { role: "user", content: trimmed },
            { role: "assistant", content: outcome.message }],
        });
      }
      if (isNegative(trimmed)) {
        clearPendingConfirmation();
        const reply = "Okay, I won't print it.";
        return res.json({
          reply,
          receipt: withTotals(getReceipt()),
          action: null,
          history: [...(history || []),
            { role: "user", content: trimmed },
            { role: "assistant", content: reply }],
        });
      }
      // Not a clear yes/no — fall through to agent so user can keep editing
    }

    const settings = getSettings();
    const result = await runReceiptAgent({
      message: trimmed,
      history,
      receipt: getReceipt(),
      printerConnected: Boolean(printerConnected),
      defaultLinePrice: settings.defaultLinePrice,
    });
    saveReceipt(result.receipt);

    // ── Print intent → prepare & ask for confirmation ──────────────────
    if (result.action === "print") {
      const prep = await prepareForPrint(result.receipt, getPrinterConfig());
      if (!prep.ok) {
        return res.json({
          reply: prep.message,
          receipt: withTotals(result.receipt),
          action: null,
          history: result.history,
        });
      }
      setPendingConfirmation({ requestedAt: Date.now() });
      return res.json({
        reply: prep.message,
        receipt: withTotals(result.receipt),
        action: "confirm_print",
        history: result.history,
      });
    }

    res.json({
      reply: result.reply,
      receipt: withTotals(result.receipt),
      action: result.action,
      history: result.history,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post("/print", async (req, res) => {
  try {
    const receipt = req.body.receipt || getReceipt();
    const config = getPrinterConfig();
    const result = await printReceipt(receipt, config);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/printer/status", async (req, res) => {
  const config = getPrinterConfig();
  const status = await checkPrinterConnection(config);
  res.json({ ...status, config });
});

router.post("/printer/config", (req, res) => {
  const config = savePrinterConfig(req.body);
  res.json({ config });
});

router.get("/management", (req, res) => {
  res.json({ template: getTemplate(), printerConfig: getPrinterConfig(), settings: getSettings() });
});

router.put("/management", (req, res) => {
  const { template, printerConfig, settings } = req.body;
  if (template) saveTemplate(template);
  if (printerConfig) savePrinterConfig(printerConfig);
  if (settings) saveSettings(settings);
  res.json({
    template: getTemplate(),
    printerConfig: getPrinterConfig(),
    settings: getSettings(),
  });
});

// ── Known items vocabulary ───────────────────────────────────────────────────
router.get("/known-items", (req, res) => {
  res.json({ items: getKnownItems() });
});

router.post("/known-items", (req, res) => {
  const { name, price } = req.body;
  if (!name) return res.status(400).json({ error: "name required" });
  learnItem(name, price ?? 3.0);
  res.json({ items: getKnownItems() });
});

router.delete("/known-items/:key", (req, res) => {
  forgetItem(req.params.key);
  res.json({ items: getKnownItems() });
});

// TTS — Kokoro (offline, near-human), falls back to OS voices if the
// Kokoro server (tts-server/server.py) isn't running.
const KOKORO_URL   = process.env.KOKORO_TTS_URL || "http://localhost:5050";
const KOKORO_VOICE = process.env.KOKORO_VOICE || "af_heart";

router.get("/tts", async (req, res) => {
  const rawText = String(req.query.text || "").slice(0, 300).trim();
  if (!rawText) return res.status(400).json({ error: "text required" });

  const voice = String(req.query.voice || KOKORO_VOICE);
  const speed = String(req.query.speed || "1.0");

  try {
    const url = `${KOKORO_URL}/tts?text=${encodeURIComponent(rawText)}&voice=${encodeURIComponent(voice)}&speed=${encodeURIComponent(speed)}`;
    const kokoroRes = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!kokoroRes.ok) throw new Error(`Kokoro server responded ${kokoroRes.status}`);
    const buf = Buffer.from(await kokoroRes.arrayBuffer());
    res.setHeader("Content-Type", "audio/wav");
    return res.send(buf);
  } catch (err) {
    console.warn("[tts] Kokoro unavailable, falling back to OS voice:", err.message);
    return osSpeak(rawText, res);
  }
});

// ── Fallback: OS-level TTS (macOS `say` / Windows PowerShell / espeak) ────
async function osSpeak(rawText, res) {
  const text = rawText.replace(/"/g, "'").replace(/\\/g, "");

  const { exec } = await import("child_process");
  const os       = await import("os");
  const pathMod  = await import("path");
  const fs       = await import("fs");
  const platform = os.default.platform();
  const tmpBase  = pathMod.default.join(os.default.tmpdir(), `tts-${Date.now()}`);

  if (platform === "darwin") {
    const out = tmpBase + ".wav";
    exec(`say -v "Karen" -r 170 -o "${out}" --data-format=LEF32@22050 "${text}"`, (err) => {
      if (err) return res.status(500).json({ error: "say failed: " + err.message });
      res.setHeader("Content-Type", "audio/wav");
      const s = fs.default.createReadStream(out);
      s.pipe(res);
      s.on("end",   () => fs.default.unlink(out, () => {}));
      s.on("error", () => { res.end(); fs.default.unlink(out, () => {}); });
    });
  } else if (platform === "win32") {
    const out = tmpBase + ".wav";
    const ps  = `Add-Type -AssemblyName System.Speech;$s=New-Object System.Speech.Synthesis.SpeechSynthesizer;$s.SetOutputToWaveFile('${out.replace(/\\/g, "\\\\")}');$s.Speak("${text.replace(/'/g, "\\'")}");$s.Dispose();`;
    exec(`powershell -Command "${ps}"`, (err) => {
      if (err) return res.status(500).json({ error: "PowerShell TTS failed" });
      res.setHeader("Content-Type", "audio/wav");
      const s = fs.default.createReadStream(out);
      s.pipe(res);
      s.on("end",   () => fs.default.unlink(out, () => {}));
      s.on("error", () => { res.end(); fs.default.unlink(out, () => {}); });
    });
  } else {
    const out = tmpBase + ".wav";
    exec(`espeak -w "${out}" "${text}"`, (err) => {
      if (err) return res.status(500).json({ error: "espeak not found" });
      res.setHeader("Content-Type", "audio/wav");
      const s = fs.default.createReadStream(out);
      s.pipe(res);
      s.on("end",   () => fs.default.unlink(out, () => {}));
      s.on("error", () => { res.end(); fs.default.unlink(out, () => {}); });
    });
  }
}

export default router;
