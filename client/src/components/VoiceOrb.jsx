import { useRef, useState, useEffect } from "react";
import { Mic } from "lucide-react";
import { isSupported, startLiveTranscription, startConversationMode } from "../lib/speechToText.js";
import { stop as stopSpeaking } from "../lib/textToSpeech.js";

export default function VoiceOrb({ onTranscript, disabled, mode = "standard", onModeChange, convResumeRef, convStopRef }) {
  const [state, setState] = useState("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [interim, setInterim] = useState("");
  const recognitionRef = useRef(null);
  const errorTimerRef = useRef(null);
  const convRef = useRef(null);

  useEffect(() => {
    if (mode === "standard") {
      convRef.current?.stop();
      convRef.current = null;
      setState("idle");
      setInterim("");
    }
  }, [mode]);

  useEffect(() => {
    if (disabled && state === "recording") {
      recognitionRef.current?.stop();
      convRef.current?.pause?.();
      setState(mode === "conversation" ? "waiting" : "idle");
    }
  }, [disabled]);

  function showError(msg) {
    setErrorMsg(msg);
    setState("error");
    clearTimeout(errorTimerRef.current);
    errorTimerRef.current = setTimeout(() => { setState("idle"); setErrorMsg(""); }, 4500);
  }

  function startStandard() {
    if (!isSupported()) { showError("Not supported — use Chrome or Safari."); return; }
    setState("recording");
    const { stop } = startLiveTranscription({
      onFinal: (text) => { setState("idle"); if (text) onTranscript(text); },
      onError: (msg) => showError(msg),
    });
    recognitionRef.current = { stop };
  }

  function handleStandardClick() {
    if (disabled) return;
    if (state === "recording") { recognitionRef.current?.stop(); setState("idle"); }
    else startStandard();
  }

  function startConversation() {
    if (!isSupported()) { showError("Not supported — use Chrome or Safari."); return; }
    const ctrl = startConversationMode({
      onFinal: (text) => {
        if (!text) return;
        setInterim("");
        ctrl.pause();
        setState("waiting");
        onTranscript(text);
        // Resume is triggered by convResumeRef after TTS finishes
        // No auto-restart timer — prevents mic picking up AI speech
        if (convResumeRef) {
          convResumeRef.current = () => {
            if (convRef.current === ctrl) { ctrl.resume(); setState("recording"); }
          };
        }
      },
      onInterim: (text) => setInterim(text),
      onListening: (listening) => {
        if (convRef.current === ctrl) setState(listening ? "recording" : "idle");
      },
      onError: (msg) => showError(msg),
    });
    convRef.current = ctrl;
    setState("recording");
  }

  function stopConversation() {
    convRef.current?.stop();
    convRef.current = null;
    setState("idle");
    setInterim("");
    stopSpeaking();
  }
  if (convStopRef) convStopRef.current = stopConversation;

  function handleConvClick() {
    if (state === "recording") stopConversation();
    else if (state === "waiting") {
      convRef.current?.resume?.();
      setState("recording");
    }
    else startConversation();
  }

  const isListening = state === "recording";
  const isWaiting   = state === "waiting";
  const isError     = state === "error";
  const isActive    = isListening || isWaiting;
  const isDisabled  = mode === "conversation" ? false : (disabled && !isActive);

  const orbSize  = "clamp(110px, 10vw, 150px)";
  const iconSize = "clamp(62px, 6vw, 82px)";

  const orbColor = isError   ? "linear-gradient(145deg, #f87171, #ef4444)"
    : isWaiting              ? "linear-gradient(145deg, #a78bfa, #7c3aed)"
    : isListening            ? "linear-gradient(145deg, #ef4444, #dc2626)"
    :                          "linear-gradient(145deg, #966CF6 0%, #6151F0 52%, #405EF4 100%)";

  const orbShadow = isError  ? "0 0 0 9px rgba(239,68,68,0.10), 0 20px 40px rgba(239,68,68,0.30)"
    : isWaiting              ? "0 0 0 9px rgba(124,58,237,0.12), 0 0 0 18px rgba(124,58,237,0.05), 0 20px 40px rgba(124,58,237,0.30)"
    : isListening            ? "0 0 0 10px rgba(239,68,68,0.12), 0 0 0 22px rgba(239,68,68,0.06), 0 25px 55px rgba(220,38,38,0.40)"
    :                          "0 0 0 9px rgba(116,94,245,0.08), 0 0 0 18px rgba(116,94,245,0.04), 0 25px 55px rgba(80,65,230,0.30)";

  const statusText = isError   ? (errorMsg.length > 28 ? "Mic error" : errorMsg)
    : isWaiting && mode === "conversation" ? "Tap to answer"
    : isWaiting              ? "Processing…"
    : isListening            ? "Listening… tap to stop"
    : mode === "conversation" ? "Tap to start conversation"
    :                           "Tap to speak";

  const handleClick = mode === "conversation" ? handleConvClick : handleStandardClick;

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:16, width:"100%" }}>
      <div style={{ textAlign:"center" }}>
        <h1 style={{ fontSize:"clamp(16px, 1.5vw, 22px)", fontWeight:780, color:"#171B34", lineHeight:1.2, margin:0 }}>Hi! What can I help with?</h1>
        <p style={{ fontSize:12, color:"#65708A", marginTop:4 }}>{mode==="conversation"?"Conversation mode — hands-free":"Speak naturally, I'm listening."}</p>
      </div>

      <div style={{ position:"relative", display:"flex", alignItems:"center", justifyContent:"center", width:"100%", maxWidth:380 }}>
        <div style={{ position:"absolute", left:0, right:0, display:"flex", alignItems:"center", justifyContent:"center", gap:3, height:44, pointerEvents:"none" }}>
          {[0.3,0.6,0.85,1,0.75,0.55,0.9,0.65,0.4,0.8,1,0.7,0.5,0.45,0.9,0.6,0.35].map((h,i)=>(
            <div key={i} style={{ width:3, borderRadius:4, background:`rgba(${isListening?"239,68,68":isWaiting?"124,58,237":"91,76,240"},${isActive?0.5:0.18})`, height:`${h*34}px`, transition:"background 0.3s", animation:isListening?`bar-dance ${0.8+i*0.07}s ease-in-out ${i*0.04}s infinite alternate`:"none" }} />
          ))}
        </div>
        <button onClick={handleClick} disabled={isDisabled} aria-label={statusText}
          style={{ position:"relative", zIndex:2, width:orbSize, height:orbSize, borderRadius:"50%", background:orbColor, border:"5px solid rgba(255,255,255,0.92)", boxShadow:orbShadow, display:"flex", alignItems:"center", justifyContent:"center", cursor:isDisabled?"not-allowed":"pointer", transition:"all 220ms ease", opacity:isDisabled?0.7:1, flexShrink:0 }}
          className={isListening?"mic-listening":""}>
          <Mic size={parseInt(iconSize)||64} color="white" strokeWidth={2} style={{width:iconSize,height:iconSize}} />
        </button>
      </div>

      <div style={{ minWidth:160, height:40, borderRadius:999, padding:"0 16px", background:"rgba(255,255,255,0.92)", border:`1px solid ${isError?"#FECDCD":isListening?"#C3F0D8":isWaiting?"#DDD0FF":"#ECEEF5"}`, boxShadow:"0 6px 16px rgba(50,45,120,0.08)", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
        <span style={{ width:9, height:9, borderRadius:"50%", flexShrink:0, background:isError?"#EF4444":isListening?"#20C875":isWaiting?"#7C3AED":"#C8CADB" }} />
        <span style={{ fontSize:13, fontWeight:650, color:"#30384F", whiteSpace:"nowrap" }}>{statusText}</span>
      </div>

      {mode==="conversation" && interim && (
        <p style={{ fontSize:11, color:"#98A1B5", textAlign:"center", maxWidth:260, margin:0 }}>
          "{interim}"
        </p>
      )}

      {onModeChange && (
        <div style={{ display:"flex", alignItems:"center", gap:4, background:"rgba(255,255,255,0.85)", borderRadius:999, border:"1px solid #E8EAF4", padding:"4px 6px", boxShadow:"0 2px 8px rgba(55,49,120,0.06)" }}>
          {[["standard","Standard"],["conversation","Conversation"]].map(([m,label])=>(
            <button key={m} onClick={()=>onModeChange(m)} style={{ borderRadius:999, border:"none", cursor:"pointer", padding:"5px 14px", fontSize:12, fontWeight:650, fontFamily:"inherit", transition:"all 180ms ease", background:mode===m?"linear-gradient(135deg, #5B4CF0, #4F63F5)":"transparent", color:mode===m?"white":"#65708A", boxShadow:mode===m?"0 2px 8px rgba(91,76,240,0.20)":"none" }}>{label}</button>
          ))}
        </div>
      )}

      <style>{`@keyframes bar-dance{from{transform:scaleY(0.5)}to{transform:scaleY(1)}}@media(prefers-reduced-motion:reduce){.mic-listening{animation:none!important}}`}</style>
    </div>
  );
}
