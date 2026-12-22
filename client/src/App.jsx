import { useEffect, useState } from "react";
import NavBar from "./components/NavBar.jsx";
import MainScreen from "./components/MainScreen.jsx";
import PrinterPage from "./components/PrinterPage.jsx";
import ManagementPage from "./components/ManagementPage.jsx";
import { getState, getPrinterStatus } from "./api.js";
import { stop as stopSpeaking } from "./lib/textToSpeech.js";

export default function App() {
  const [page, setPage] = useState("main");
  const [receipt, setReceipt] = useState(null);
  const [template, setTemplate] = useState(null);
  const [settings, setSettings] = useState(null);
  const [printerStatus, setPrinterStatus] = useState(null);
  const [showEdit, setShowEdit] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [printTrigger, setPrintTrigger] = useState(0);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  useEffect(() => {
    load();
    refreshPrinterStatus();
  }, []);

  function load() {
    getState().then((data) => {
      setReceipt(data.receipt);
      setTemplate(data.template);
      setSettings(data.settings);
    });
  }

  function refreshPrinterStatus() {
    getPrinterStatus()
      .then(setPrinterStatus)
      .catch(() => setPrinterStatus(null));
  }

  if (!receipt || !template || !settings) {
    return <div className="h-screen flex items-center justify-center text-ink-soft">Loading…</div>;
  }

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#EDE8DC", overflow: "hidden" }}>
      <NavBar
        page={page}
        onNavigate={setPage}
        printerStatus={printerStatus}
        onEditReceipt={() => setShowEdit(true)}
        onPrint={() => setPrintTrigger(t => t + 1)}
        onReset={() => setResetTrigger(t => t + 1)}
        printing={printing}
        voiceEnabled={voiceEnabled}
        onToggleVoice={() => {
          if (voiceEnabled) stopSpeaking();
          setVoiceEnabled(v => !v);
        }}
      />

      {page === "main" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 0 }}>
          <MainScreen
            receipt={receipt}
            setReceipt={setReceipt}
            printerStatus={printerStatus}
            settings={settings}
            showEdit={showEdit}
            setShowEdit={setShowEdit}
            printTrigger={printTrigger}
            resetTrigger={resetTrigger}
            onPrintingChange={setPrinting}
            voiceEnabled={voiceEnabled}
          />
        </div>
      )}

      {page === "printer" && (
        <PrinterPage
          receipt={receipt}
          printerStatus={printerStatus}
          refreshStatus={refreshPrinterStatus}
          template={template}
        />
      )}

      {page === "management" && (
        <ManagementPage
          template={template}
          settings={settings}
          onSaved={(result) => {
            setTemplate(result.template);
            setSettings(result.settings);
            getState().then((data) => setReceipt(data.receipt)).catch(() => {});
          }}
        />
      )}
    </div>
  );
}
