import { useState } from "react";
import { Wifi, Usb, Bluetooth, CircleCheck, CircleX, Printer, Zap } from "lucide-react";
import { getPrinterStatus, updatePrinterConfig, printReceipt } from "../api.js";

const CONNECTION_TYPES = [
  { id: "network",   label: "Network",   Icon: Wifi },
  { id: "usb",       label: "USB",       Icon: Usb },
  { id: "bluetooth", label: "Bluetooth", Icon: Bluetooth },
];

function Toggle({ on, onChange, label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <button onClick={() => onChange(!on)}
        style={{
          width: 44, height: 24, borderRadius: 999, flexShrink: 0,
          background: on ? "#5B4CF0" : "#D0D3E0",
          border: "none", cursor: "pointer", position: "relative",
          transition: "background 200ms ease", padding: 0,
        }}>
        <span style={{
          position: "absolute", top: 3,
          left: on ? 23 : 3,
          width: 18, height: 18, borderRadius: "50%",
          background: "white",
          boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
          transition: "left 200ms ease",
        }} />
      </button>
      <span style={{ fontSize: 13, color: "#35405A", fontWeight: 500 }}>{label}</span>
    </div>
  );
}

const inputStyle = {
  width: "100%", borderRadius: 10,
  border: "1px solid #E8EAF4",
  padding: "9px 12px", fontSize: 13,
  fontFamily: "ui-monospace, monospace",
  color: "#1F2640", background: "white",
  outline: "none", transition: "border-color 180ms",
  boxSizing: "border-box",
};

export default function PrinterPage({ receipt, printerStatus, refreshStatus, template }) {
  const isWin = typeof navigator !== "undefined" && navigator?.platform?.toLowerCase().includes("win");
  const USB_HINT = isWin ? "e.g. \\\\.\\USB001" : "e.g. /dev/usb/lp0";
  const BT_HINT  = isWin ? "e.g. COM3"          : "e.g. /dev/rfcomm0";

  const cfg = printerStatus?.config || {};
  const [connectionType, setConnectionType] = useState(cfg.connectionType || "network");
  const [ip,        setIp]       = useState(cfg.ip        || "");
  const [port,      setPort]     = useState(cfg.port      || 9100);
  const [usbDevice, setUsbDevice] = useState(cfg.usbDevice || "");
  const [btDevice,  setBtDevice]  = useState(cfg.btDevice  || "");
  const [simulate,  setSimulate]  = useState(cfg.simulate !== false);
  const [testing,   setTesting]   = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [printing,  setPrinting]  = useState(false);
  const [printResult, setPrintResult] = useState(null);

  function buildConfig() {
    return { connectionType, ip, port: Number(port), usbDevice, btDevice, simulate };
  }

  async function handleConnect() {
    setTesting(true); setTestResult(null);
    try {
      await updatePrinterConfig(buildConfig());
      const status = await getPrinterStatus();
      setTestResult(status); refreshStatus();
    } catch (err) {
      setTestResult({ connected: false, error: err.message });
    } finally { setTesting(false); }
  }

  async function handleDisconnect() {
    setSimulate(true);
    await updatePrinterConfig({ simulate: true });
    setTestResult(null); refreshStatus();
  }

  async function handleTestPrint() {
    setPrinting(true); setPrintResult(null);
    try {
      const result = await printReceipt(receipt);
      setPrintResult(result);
    } catch (err) {
      setPrintResult({ simulated: true, warning: err.message });
    } finally { setPrinting(false); }
  }

  const isConnected = printerStatus?.connected;
  const isSimulated = printerStatus?.simulate;

  const card = {
    background: "rgba(255,255,255,0.88)",
    border: "1px solid #E8EAF4",
    borderRadius: 18,
    padding: "18px 20px",
    boxShadow: "0 8px 24px rgba(55,49,120,0.07)",
    marginBottom: 14,
  };

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
      <div style={{ maxWidth: 460, margin: "0 auto" }}>

        {/* Promoted model card */}
        <div style={{ ...card, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
            background: "linear-gradient(135deg, #5B4CF0, #7357F5)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 12px rgba(91,76,240,0.22)",
          }}>
            <Printer size={20} color="white" strokeWidth={2} />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 750, color: "#171B34" }}>{template?.printerModel}</div>
            <div style={{ fontSize: 12, color: "#65708A", marginTop: 2, lineHeight: 1.4 }}>{template?.printerBenefit}</div>
          </div>
        </div>

        {/* Status + simulate card */}
        <div style={card}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            {/* Status pill */}
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "6px 12px", borderRadius: 999,
              background: isConnected ? "#EAF9F1" : isSimulated ? "#FFF3E8" : "#FFF0F0",
              border: `1px solid ${isConnected ? "#B8EDD3" : isSimulated ? "#FCDEC0" : "#FECDCD"}`,
            }}>
              {isConnected
                ? <CircleCheck size={14} color="#16A765" strokeWidth={2} />
                : isSimulated
                ? <Zap size={14} color="#F97316" strokeWidth={2} />
                : <CircleX size={14} color="#EF4444" strokeWidth={2} />}
              <span style={{
                fontSize: 12, fontWeight: 650,
                color: isConnected ? "#0D7A4A" : isSimulated ? "#C2600A" : "#C12020",
              }}>
                {isConnected ? "Connected" : isSimulated ? "Simulated" : "Offline"}
              </span>
            </div>

            {/* Simulate toggle */}
            <Toggle
              on={simulate}
              onChange={(val) => {
                setSimulate(val);
                updatePrinterConfig({ ...buildConfig(), simulate: val }).then(refreshStatus);
              }}
              label="Simulate"
            />
          </div>

          {/* Connection type tabs */}
          <div style={{ marginBottom: 14 }}>
            <p style={{ fontSize: 12, color: "#65708A", fontWeight: 600, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Connection type
            </p>
            <div style={{ display: "flex", gap: 6 }}>
              {CONNECTION_TYPES.map(({ id, label, Icon }) => {
                const active = connectionType === id;
                return (
                  <button key={id} onClick={() => setConnectionType(id)}
                    style={{
                      flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
                      gap: 6, height: 38, borderRadius: 10, border: "none", cursor: "pointer",
                      fontSize: 12, fontWeight: 650, fontFamily: "inherit",
                      transition: "all 180ms ease",
                      background: active ? "linear-gradient(135deg, #5B4CF0, #4F63F5)" : "#F4F5FA",
                      color: active ? "white" : "#65708A",
                      boxShadow: active ? "0 4px 12px rgba(91,76,240,0.22)" : "none",
                    }}>
                    <Icon size={14} strokeWidth={2} />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Connection fields */}
          {connectionType === "network" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              <input value={ip} onChange={e => setIp(e.target.value)}
                placeholder="Printer IP — e.g. 192.168.1.50"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "#5B4CF0"}
                onBlur={e => e.target.style.borderColor = "#E8EAF4"} />
              <input value={port} onChange={e => setPort(e.target.value)}
                placeholder="Port — e.g. 9100"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "#5B4CF0"}
                onBlur={e => e.target.style.borderColor = "#E8EAF4"} />
            </div>
          )}

          {connectionType === "usb" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              <input value={usbDevice} onChange={e => setUsbDevice(e.target.value)}
                placeholder={USB_HINT}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "#5B4CF0"}
                onBlur={e => e.target.style.borderColor = "#E8EAF4"} />
              <p style={{ fontSize: 11, color: "#98A1B5", lineHeight: 1.5 }}>
                macOS/Linux: <code style={{ background: "#F0F1F7", padding: "1px 4px", borderRadius: 4 }}>ls /dev/tty.Citizen*</code> after plugging in.
                Windows: Device Manager → Ports.
              </p>
            </div>
          )}

          {connectionType === "bluetooth" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              <input value={btDevice} onChange={e => setBtDevice(e.target.value)}
                placeholder={BT_HINT}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "#5B4CF0"}
                onBlur={e => e.target.style.borderColor = "#E8EAF4"} />
              <p style={{ fontSize: 11, color: "#98A1B5", lineHeight: 1.5 }}>
                Pair the printer in OS Bluetooth settings first, then enter the serial port path.
              </p>
            </div>
          )}

          {/* Test result */}
          {testResult && (
            <div style={{
              padding: "8px 12px", borderRadius: 10, marginBottom: 12,
              background: testResult.connected ? "#EAF9F1" : "#FFF0F0",
              border: `1px solid ${testResult.connected ? "#B8EDD3" : "#FECDCD"}`,
              fontSize: 12, color: testResult.connected ? "#0D7A4A" : "#C12020",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              {testResult.connected
                ? <CircleCheck size={14} strokeWidth={2} />
                : <CircleX size={14} strokeWidth={2} />}
              {testResult.connected ? "Connected to printer."
                : testResult.error ? `Could not connect: ${testResult.error}`
                : "Not connected (simulate mode active)."}
            </div>
          )}

          {/* Connect / Disconnect */}
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={handleConnect} disabled={testing}
              style={{
                flex: 1, height: 40, borderRadius: 10, border: "none",
                background: "linear-gradient(135deg, #5B4CF0, #4F63F5)",
                color: "white", fontSize: 13, fontWeight: 650,
                cursor: "pointer", opacity: testing ? 0.6 : 1,
                fontFamily: "inherit", transition: "opacity 180ms",
                boxShadow: "0 4px 12px rgba(91,76,240,0.20)",
              }}>
              {testing ? "Connecting…" : "Connect"}
            </button>
            <button onClick={handleDisconnect}
              style={{
                flex: 1, height: 40, borderRadius: 10,
                border: "1px solid #E8EAF4", background: "white",
                color: "#65708A", fontSize: 13, fontWeight: 650,
                cursor: "pointer", fontFamily: "inherit",
                transition: "all 180ms",
              }}>
              Disconnect
            </button>
          </div>
        </div>

        {/* Test print card */}
        <div style={card}>
          <button onClick={handleTestPrint} disabled={printing}
            style={{
              width: "100%", height: 44, borderRadius: 12, border: "none",
              background: "linear-gradient(135deg, #16A765, #12C070)",
              color: "white", fontSize: 14, fontWeight: 650,
              cursor: "pointer", opacity: printing ? 0.6 : 1,
              fontFamily: "inherit", transition: "opacity 180ms",
              boxShadow: "0 4px 14px rgba(22,167,101,0.25)",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}>
            <Printer size={16} strokeWidth={2} />
            {printing ? "Printing…" : "Test Print"}
          </button>
          {printResult && (
            <div style={{
              marginTop: 10, padding: "8px 12px", borderRadius: 10,
              background: printResult.simulated && printResult.warning ? "#FFF3E8" : "#EAF9F1",
              border: `1px solid ${printResult.simulated && printResult.warning ? "#FCDEC0" : "#B8EDD3"}`,
              fontSize: 12,
              color: printResult.simulated && printResult.warning ? "#C2600A" : "#0D7A4A",
            }}>
              {printResult.simulated
                ? printResult.warning || "Printed to simulation — check the server terminal."
                : "Sent to the printer successfully."}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
