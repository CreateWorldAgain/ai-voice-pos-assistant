import { useState } from "react";
import {
  AudioLines, Printer, SlidersHorizontal,
  Sun, Moon, Pencil, RotateCcw, Menu, X, Volume2, VolumeX,
} from "lucide-react";
import { speak } from "../lib/textToSpeech.js";

export default function NavBar({ page, onNavigate, printerStatus, onEditReceipt, onPrint, onReset, printing, voiceEnabled, onToggleVoice }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const statusColor = printerStatus?.simulate ? "#F97316"
    : printerStatus?.connected ? "#16A765" : "#EF4444";
  const statusLabel = printerStatus?.simulate ? "Simulated"
    : printerStatus?.connected ? "Connected" : "Offline";

  const tabs = [
    { id: "main",       label: "Voice Print",  Icon: AudioLines },
    { id: "printer",    label: "Printer",       Icon: Printer },
    { id: "management", label: "Manage",        Icon: SlidersHorizontal },
  ];

  return (
    <header className="app-header">
      {/* ── Logo ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 12,
          background: "linear-gradient(135deg, #5B4CF0, #4F63F5)",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 4px 14px rgba(91,76,240,0.30)",
          flexShrink: 0,
        }}>
          <AudioLines size={17} color="white" strokeWidth={2} />
        </div>
        <span style={{ fontSize: 16, fontWeight: 750, color: "#171B34", letterSpacing: "-0.3px" }}
          className="hidden sm:inline">
          Citizen Voice Print
        </span>
        <span style={{ fontSize: 18, fontWeight: 750, color: "#171B34" }}
          className="sm:hidden">CVP</span>
      </div>

      {/* ── Center nav ── */}
      <nav style={{ display: "flex", alignItems: "center", gap: 4 }} className="hidden sm:flex">
        {tabs.map(({ id, label, Icon }) => {
          const active = page === id;
          return (
            <button key={id} onClick={() => onNavigate(id)}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                height: 36, padding: "0 12px",
                borderRadius: 14, border: "none", cursor: "pointer",
                fontSize: 13, fontWeight: 600, fontFamily: "inherit",
                transition: "all 180ms ease",
                ...(active ? {
                  background: "linear-gradient(135deg, #5B4CF0, #4F63F5)",
                  color: "white",
                  boxShadow: "0 8px 20px rgba(91,76,240,0.24)",
                } : {
                  background: "transparent",
                  color: "#65708A",
                }),
              }}>
              <Icon size={15} strokeWidth={active ? 2.2 : 1.9} />
              {label}
            </button>
          );
        })}
      </nav>

      {/* ── Right controls ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        {/* Status dot */}
        <div className="hidden md:flex" style={{ alignItems: "center", gap: 6, marginRight: 4 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor, flexShrink: 0 }} />
          <span style={{ fontSize: 12, color: "#65708A", whiteSpace: "nowrap" }}>{statusLabel}</span>
        </div>

        {/* Action buttons — main page only */}
        {page === "main" && (<>
          <button onClick={onEditReceipt} className="btn-base hidden sm:inline-flex"
            style={{ background: "white", border: "1px solid #E8EAF4", color: "#35405A", padding: "0 14px" }}>
            <Pencil size={16} strokeWidth={2} />
            <span className="hidden lg:inline">Edit</span>
          </button>
          <button onClick={onPrint} disabled={printing} className="btn-base"
            style={{ background: "#16A765", color: "white", padding: "0 16px",
              opacity: printing ? 0.6 : 1,
              boxShadow: "0 4px 14px rgba(22,167,101,0.28)" }}>
            <Printer size={16} strokeWidth={2} />
            <span className="hidden lg:inline">{printing ? "Printing…" : "Print"}</span>
          </button>
          <button onClick={onReset} className="btn-base hidden sm:inline-flex"
            style={{ background: "white", border: "1px solid #F1DADA", color: "#EF4444", padding: "0 14px" }}>
            <RotateCcw size={16} strokeWidth={2} />
            <span className="hidden lg:inline">Reset</span>
          </button>
        </>)}

        {/* Voice output toggle */}
        {onToggleVoice && (
          <>
            {/* Mute/unmute toggle */}
            <button onClick={onToggleVoice}
              title={voiceEnabled ? "Mute AI voice" : "Enable AI voice"}
              style={{
                width: 34, height: 34, borderRadius: 10, border: "1px solid #E8EAF4",
                background: voiceEnabled ? "#EEF1FF" : "white",
                color: voiceEnabled ? "#5B4CF0" : "#98A1B5",
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer", flexShrink: 0, transition: "all 180ms ease",
              }}>
              {voiceEnabled ? <Volume2 size={16} strokeWidth={2} /> : <VolumeX size={16} strokeWidth={2} />}
            </button>
          </>
        )}

        {/* User avatar */}
        <div style={{
          width: 36, height: 36, borderRadius: "50%",
          background: "linear-gradient(135deg, #5B4CF0, #7A5CF6)",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "white", fontWeight: 700, fontSize: 13,
          flexShrink: 0, cursor: "default",
        }}>A</div>

        {/* Mobile menu button */}
        <button onClick={() => setMenuOpen(o => !o)} className="sm:hidden btn-base"
          style={{ width: 32, height: 32, background: "white", border: "1px solid #E8EAF4",
            color: "#65708A", padding: 0, borderRadius: 10 }}>
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile dropdown */}
      {menuOpen && (
        <div style={{
          position: "absolute", top: "100%", left: 0, right: 0,
          background: "rgba(255,255,255,0.96)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid #ECEEF5",
          boxShadow: "0 8px 24px rgba(55,49,120,0.10)",
          zIndex: 100,
        }}>
          {tabs.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => { onNavigate(id); setMenuOpen(false); }}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                width: "100%", padding: "14px 20px",
                background: page === id ? "#F2F0FF" : "transparent",
                color: page === id ? "#5B4CF0" : "#65708A",
                fontWeight: 600, fontSize: 14, border: "none",
                borderBottom: "1px solid #F0F0F5", cursor: "pointer",
                fontFamily: "inherit",
              }}>
              <Icon size={15} strokeWidth={2} />
              {label}
            </button>
          ))}
          {page === "main" && (
            <div style={{ display: "flex", gap: 8, padding: 12 }}>
              <button onClick={() => { onEditReceipt(); setMenuOpen(false); }} className="btn-base"
                style={{ flex: 1, background: "white", border: "1px solid #E8EAF4", color: "#35405A" }}>
                <Pencil size={15} /> Edit
              </button>
              <button onClick={() => { onReset(); setMenuOpen(false); }} className="btn-base"
                style={{ flex: 1, background: "white", border: "1px solid #F1DADA", color: "#EF4444" }}>
                <RotateCcw size={15} /> Reset
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
