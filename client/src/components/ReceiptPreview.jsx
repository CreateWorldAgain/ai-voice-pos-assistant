import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import { Coffee, Printer, CircleCheck } from "lucide-react";

const fmt = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

function QRCanvas({ text }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    if (canvasRef.current && text) {
      QRCode.toCanvas(canvasRef.current, text, { width: 64, margin: 1 }, () => {});
    }
  }, [text]);
  return <canvas ref={canvasRef} style={{ borderRadius: 8 }} />;
}

function ItemIcon({ name }) {
  const lower = (name || "").toLowerCase();
  const color = lower.includes("cappuccino") || lower.includes("coffee") || lower.includes("espresso")
    ? "#6151F0" : "#5B4CF0";
  return (
    <div style={{
      width: 22, height: 22, borderRadius: 6, flexShrink: 0,
      background: "#F5F6FA",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <Coffee size={13} color={color} strokeWidth={2} />
    </div>
  );
}

export default function ReceiptPreview({ receipt, onPrint }) {
  if (!receipt) return null;
  const totals = receipt.totals;

  return (
    <div style={{ width: "100%", maxWidth: 260 }}>
      {/* Outer receipt card */}
      <div style={{
        background: "#FBFAF6",
        borderRadius: "20px 20px 0 0",
        boxShadow: "0 8px 32px rgba(55,49,120,0.10)",
        border: "1px solid #ECEEF5",
        padding: "12px 14px 10px",
        fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
      }}>

        {/* Logo & business name */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, marginBottom: 8 }}>
          <div style={{
            width: 34, height: 34, borderRadius: "50%",
            background: "linear-gradient(135deg, #5B4CF0, #7357F5)",
            boxShadow: "0 8px 20px rgba(91,76,240,0.25)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Coffee size={15} color="white" strokeWidth={2} />
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: "#171B34", lineHeight: 1.2 }}>
              {receipt.businessName}
            </div>
            {receipt.tagline && (
              <div style={{ fontSize: 13, color: "#5B4CF0", marginTop: 4, fontWeight: 800, letterSpacing: "0.2px" }}>
                {receipt.tagline}
              </div>
            )}
            <div style={{ fontSize: 11, color: "#7C8498", marginTop: 2 }}>
              Receipt #{receipt.receiptNumber}
            </div>
          </div>
        </div>

        {/* Dashed divider */}
        <div style={{ borderTop: "1.5px dashed #E1E4ED", margin: "0 0 16px" }} />

        {/* Date & customer */}
        <div style={{ fontSize: 11, color: "#65708A", lineHeight: 1.6, marginBottom: 8 }}>
          <div>{new Date(receipt.createdAt).toLocaleString("de-DE")}</div>
          <div>Customer: <span style={{ color: "#35405A", fontWeight: 600 }}>{receipt.customerName}</span></div>
        </div>

        {/* Item rows — gross (tax-included) prices */}
        <div style={{ display: "flex", flexDirection: "column", gap: 0, marginBottom: 8 }}>
          {receipt.lines.map((l) => {
            const taxRate = (receipt.taxRatePercent || 0) / 100;
            const grossUnit = Math.round(l.price * (1 + taxRate) * 100) / 100;
            const grossTotal = Math.round(l.qty * grossUnit * 100) / 100;
            return (
              <div key={l.id} className="receipt-line" style={{
                display: "flex", alignItems: "center", gap: 7,
                minHeight: 30, padding: "2px 0",
                borderBottom: "1px solid #F0F1F7",
              }}>
                <ItemIcon name={l.name} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 650, color: "#242A40", lineHeight: 1.3 }}>
                    {l.qty > 1 && <span style={{ color: "#5B4CF0", marginRight: 4 }}>{l.qty}×</span>}
                    {l.name}
                  </div>
                  <div style={{ fontSize: 10, color: "#98A1B5" }}>
                    {fmt.format(grossUnit)} incl. VAT
                  </div>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#20263D", flexShrink: 0 }}>
                  {fmt.format(grossTotal)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Totals — European format: net + tax + gross total */}
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {receipt.discountPercent > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
              <span style={{ color: "#16A765" }}>Discount ({receipt.discountPercent}%)</span>
              <span style={{ color: "#16A765", fontWeight: 600 }}>−{fmt.format(totals?.discountAmount ?? 0)}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#59637A" }}>
            <span>Net</span>
            <span style={{ fontWeight: 600 }}>{fmt.format((totals?.subtotal ?? 0) - (totals?.discountAmount ?? 0))}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#59637A" }}>
            <span>VAT {receipt.taxRatePercent}%</span>
            <span style={{ fontWeight: 600 }}>{fmt.format(totals?.taxAmount ?? 0)}</span>
          </div>
          {receipt.totalOverride != null && (
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#F97316" }}>
              <span>Override applied</span>
              <span style={{ fontWeight: 600 }}>{fmt.format(receipt.totalOverride)}</span>
            </div>
          )}
          {/* Total gross */}
          <div style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            marginTop: 6, paddingTop: 6,
            borderTop: "1.5px dashed #DDE1EA",
          }}>
            <span style={{ fontSize: 13, fontWeight: 780, color: "#171B34" }}>Total incl. VAT</span>
            <span style={{ fontSize: 13, fontWeight: 800, color: "#5B4CF0" }}>
              {fmt.format(totals?.total ?? 0)}
            </span>
          </div>
        </div>

        {/* Thank you */}
        {receipt.note && (
          <div style={{
            textAlign: "center", marginTop: 10,
            fontSize: 12, fontStyle: "italic", fontWeight: 650, color: "#5B4CF0",
          }}>
            {receipt.note}
          </div>
        )}

        {/* Printer info card */}
        {receipt.promoMessage && (
          <div style={{
            marginTop: 8, background: "#F7F7FC",
            border: "1px solid #E9EAF2", borderRadius: 14,
            padding: "8px 10px",
            display: "flex", alignItems: "flex-start", gap: 7,
          }}>
            <CircleCheck size={18} color="#16A765" strokeWidth={2} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#5749D7" }}>
                Printed on {receipt.printerModel}
              </div>
              <div style={{ fontSize: 10, color: "#7A8398", marginTop: 2, lineHeight: 1.4 }}>
                {receipt.promoMessage}
              </div>
            </div>
          </div>
        )}

        {/* QR code */}
        {receipt.qrText && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, marginTop: 18 }}>
            <QRCanvas text={receipt.qrText} />
            <p style={{ fontSize: 10, color: "#98A1B5", fontFamily: "monospace" }}>{receipt.qrText}</p>
          </div>
        )}
      </div>

      {/* Torn edge */}
      <div className="torn-edge" style={{ maxWidth: "100%" }} />

      {/* Print button — matches receipt width */}
      <div style={{ marginTop: 10, width: "100%", maxWidth: 260, margin: "10px auto 0" }}>
        <button
          onClick={() => onPrint?.()}
          style={{
            width: "100%", height: 44, borderRadius: "0 0 16px 16px",
            background: "linear-gradient(135deg, #5B4CF0, #6F3EF0)",
            border: "none", color: "white",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            fontSize: 13, fontWeight: 700, fontFamily: "inherit",
            letterSpacing: "0.2px",
            boxShadow: "0 8px 24px rgba(91,76,240,0.28)",
            cursor: "pointer",
            transition: "all 180ms ease",
          }}
          onMouseEnter={e => { e.currentTarget.style.opacity = "0.88"; e.currentTarget.style.transform = "translateY(-1px)"; }}
          onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "translateY(0)"; }}
        >
          <Printer size={16} strokeWidth={2} />
          Print Receipt
        </button>
      </div>
    </div>
  );
}
