import { useEffect, useRef, useState } from "react";
import VoiceOrb from "./VoiceOrb.jsx";
import AIResponseBubble from "./AIResponseBubble.jsx";
import ReceiptPreview from "./ReceiptPreview.jsx";
import ReceiptEditModal from "./ReceiptEditModal.jsx";
import { preloadSpeechModel } from "../lib/speechToText.js";
import { speak, stop as stopSpeaking } from "../lib/textToSpeech.js";
import {
  sendAgentMessage,
  saveReceipt as saveReceiptApi,
  resetReceipt as resetReceiptApi,
  getKnownItems,
  printReceipt as printReceiptApi,
} from "../api.js";

export default function MainScreen({
  receipt, setReceipt,
  printerStatus, settings,
  showEdit, setShowEdit,
  printTrigger, resetTrigger,
  onPrintingChange,
  voiceEnabled,
}) {
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);
  const [sending, setSending] = useState(false);
  const [printResult, setPrintResult] = useState(null);
  const [knownItems, setKnownItems] = useState({});
  const [voiceMode, setVoiceMode] = useState("standard");
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const convResumeRef = useRef(null);
  const convStopRef = useRef(null);
  const processingRef = useRef(false); // ref-based guard, doesn't lag like state

  useEffect(() => {
    preloadSpeechModel();
    getKnownItems().then(({ items }) => setKnownItems(items)).catch(() => {});
  }, []);
  useEffect(() => { if (printTrigger > 0) doPrint(); }, [printTrigger]);
  useEffect(() => { if (resetTrigger > 0) handleReset(); }, [resetTrigger]);

  const printerReady = Boolean(printerStatus?.connected || printerStatus?.simulate);
  const totals = receipt?.totals;

  async function handleTranscript(text) {
    // Ref-based guard prevents concurrent calls even before React re-renders
    if (processingRef.current) return;
    processingRef.current = true;
    stopSpeaking();
    setMessages((m) => [...m, { role: "user", text }]);
    setSending(true);
    try {
      const result = await sendAgentMessage({ message: text, history, printerConnected: printerReady });
      setHistory(result.history || []);
      setReceipt(result.receipt);
      setMessages((m) => [...m, { role: "assistant", text: result.reply }]);
      const printed = result.action === "print_done";
      if (printed) {
        setPrintResult(result.printResult || { simulated: true });
        await resetOrderAndDialog();
      }
      if (voiceEnabled && result.reply) {
        setTtsPlaying(true);
        speak(result.reply, {
          onDone: () => {
            setTtsPlaying(false);
            if (printed) {
              convStopRef.current?.();
            } else {
              setTimeout(() => convResumeRef.current?.(), 1000);
            }
          },
        });
      } else if (voiceMode === "conversation") {
        if (printed) {
          convStopRef.current?.();
        } else {
          setTimeout(() => convResumeRef.current?.(), 500);
        }
      }
      getKnownItems().then(({ items }) => setKnownItems(items)).catch(() => {});
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", text: `Error: ${err.message}` }]);
    } finally {
      setSending(false);
      processingRef.current = false;
    }
  }

  // Starts a fresh order after a receipt has been printed: clears the
  // working receipt back to the default template and clears the chat
  // dialog, but leaves the printResult success banner showing.
  async function resetOrderAndDialog() {
    try {
      const result = await resetReceiptApi();
      setReceipt(result.receipt);
    } catch {
      // non-fatal — keep whatever receipt we currently have
    }
    setMessages([]);
    setHistory([]);
  }

  async function doPrint(receiptToPrint) {
    onPrintingChange?.(true);
    setPrintResult(null);
    try {
      const result = await printReceiptApi(receiptToPrint || receipt);
      setPrintResult(result);
      await resetOrderAndDialog();
    } catch (err) {
      setPrintResult({ simulated: true, warning: err.message });
    } finally {
      onPrintingChange?.(false);
    }
  }

  async function handleManualSave(draft) {
    const saved = await saveReceiptApi(draft);
    setReceipt(saved.receipt);
    setShowEdit(false);
  }

  async function handleReset() {
    const result = await resetReceiptApi();
    setReceipt(result.receipt);
    setMessages([]); setHistory([]); setPrintResult(null);
  }

  const successText = printResult?.simulated
    ? printResult.warning || "Printed to simulation — check the server terminal."
    : (settings?.printSuccessTemplate || "Receipt printed successfully with the {printerModel}.")
        .replace("{printerModel}", receipt?.printerModel || "printer");

  return (
    <>
      <div className="main-layout">
        <aside className="left-panel scrollbar-thin">
          <AIResponseBubble messages={messages} onSuggest={handleTranscript} receipt={receipt} settings={settings} />
          {messages.length === 0 && settings?.voiceExamples?.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:12 }}>
                <div style={{ width:26, height:26, borderRadius:8, background:"linear-gradient(135deg, #5B4CF0, #7A5CF6)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <span style={{ fontSize: 12 }}>✨</span>
                </div>
                <span style={{ fontSize:13, fontWeight:700, color:"#5548D9" }}>Try saying…</span>
              </div>
              <div className="suggested-commands">
                {settings.voiceExamples.map((ex, i) => (
                  <button key={i} className="suggested-command" onClick={() => !sending && handleTranscript(ex)} disabled={sending}>
                    <span>{ex}</span>
                    <span style={{ fontSize:13, flexShrink:0, marginLeft:6 }}>🎙</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <main className="center-panel">
          <VoiceOrb
            onTranscript={handleTranscript}
            disabled={sending || ttsPlaying}
            mode={voiceMode}
            onModeChange={setVoiceMode}
            convResumeRef={convResumeRef}
            convStopRef={convStopRef}
          />
          {(sending || ttsPlaying) && (
            <div style={{ marginTop:16, padding:"8px 18px", borderRadius:999, background:"rgba(255,255,255,0.85)", border:"1px solid #E8EAF4", fontSize:13, color:"#65708A", fontWeight:500 }}>
              {ttsPlaying ? "Speaking…" : "Processing…"}
            </div>
          )}
          {printResult && (
            <div style={{ marginTop:20, width:"min(90%, 480px)", padding:"14px 18px", borderRadius:16, textAlign:"center", fontSize:14, fontWeight:500, background:printResult.simulated&&printResult.warning?"#FFF3E8":"#EAF9F1", color:printResult.simulated&&printResult.warning?"#C2600A":"#0D7A4A", border:`1px solid ${printResult.simulated&&printResult.warning?"#FCDEC0":"#B8EDD3"}` }}>
              {successText}
            </div>
          )}
          {messages.length > 0 && messages[messages.length-1]?.role === "user" && !sending && (
            <div style={{ position:"absolute", bottom:28, left:"50%", transform:"translateX(-50%)", width:"min(90%, 580px)", minHeight:80, padding:"16px 18px", borderRadius:20, background:"rgba(255,255,255,0.90)", border:"1px solid rgba(230,232,243,0.95)", boxShadow:"0 10px 30px rgba(55,49,120,0.09)", display:"flex", alignItems:"center", gap:14 }}>
              <div style={{ width:40, height:40, borderRadius:"50%", flexShrink:0, background:"linear-gradient(135deg, #5B4CF0, #745AF5)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <span style={{ color:"white", fontSize:16 }}>✨</span>
              </div>
              <p style={{ fontSize:15, fontWeight:600, color:"#252A42", lineHeight:1.45, flex:1, margin:0 }}>
                {messages[messages.length-1].text}
              </p>
            </div>
          )}
        </main>

        <aside className="right-panel scrollbar-thin">
          <ReceiptPreview receipt={receipt} onPrint={doPrint} />
        </aside>
      </div>

      <div className="summary-bar">
        {[
          { label:"Items",    value: receipt?.lines?.reduce((n,l)=>n+l.qty,0)||0 },
          { label:"Total",    value: new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR"}).format(totals?.total??0) },
          { label:"Tax",      value: `${receipt?.taxRatePercent??0}%` },
          { label:"Customer", value: receipt?.customerName||"Guest" },
        ].map((item,i,arr) => (
          <div key={item.label} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRight:i<arr.length-1?"1px solid #E6E8F0":"none", padding:"0 8px" }}>
            <span style={{ fontSize:15, fontWeight:750, color:"#5B4CF0", lineHeight:1.2 }}>{item.value}</span>
            <span style={{ fontSize:11, color:"#7C8498", marginTop:2 }}>{item.label}</span>
          </div>
        ))}
      </div>

      {showEdit && <ReceiptEditModal receipt={receipt} onSave={handleManualSave} onClose={() => setShowEdit(false)} />}
    </>
  );
}
