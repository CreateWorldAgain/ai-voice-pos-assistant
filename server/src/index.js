import "dotenv/config";
import express from "express";
import cors from "cors";
import apiRouter from "./routes/api.js";

const app  = express();
const PORT = process.env.PORT || 4100;

app.use(cors());
app.use(express.json());
app.use("/api", apiRouter);

app.get("/", (req, res) => {
  res.json({ ok: true, service: "citizen-voice-print-demo-server" });
});

app.listen(PORT, () => {
  console.log(`Voice-printing demo server listening on http://localhost:${PORT}`);
  console.log(
    process.env.SIMULATE_PRINTER !== "false"
      ? "Printer mode: SIMULATED"
      : `Printer mode: LIVE (${process.env.PRINTER_IP}:${process.env.PRINTER_PORT})`
  );
});
