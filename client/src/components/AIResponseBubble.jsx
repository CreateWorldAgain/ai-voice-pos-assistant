import { useState, useRef, useEffect } from "react";
import {
  PlusCircle, Pencil, Trash2, Percent, UserRound, Tag, Printer,
  ChevronRight, Sparkles, AudioLines,
} from "lucide-react";

const ACTIONS = [
  {
    id: "add",   label: "Add item",          desc: "Add a new item to the order",
    Icon: PlusCircle, color: "#4F63F5",  bg: "#EEF1FF",
    next: "add",
  },
  {
    id: "edit",  label: "Edit item",          desc: "Edit an existing item",
    Icon: Pencil,    color: "#F97316",  bg: "#FFF3E8",
    next: "edit",
  },
  {
    id: "remove",label: "Remove item",        desc: "Remove an item from the order",
    Icon: Trash2,    color: "#EF4444",  bg: "#FFF0F0",
    next: "remove",
  },
  {
    id: "totals",label: "Discounts & totals", desc: "Apply a discount or adjust totals",
    Icon: Percent,   color: "#16A765",  bg: "#EAF9F1",
    next: "totals",
  },
  {
    id: "customer",label: "Customer name",   desc: "Set or change customer name",
    Icon: UserRound, color: "#6847EE",  bg: "#F2F0FF",
    next: "customer",
  },
  {
    id: "note",  label: "Note & promo",       desc: "Add a note or promo code",
    Icon: Tag,       color: "#E9507A",  bg: "#FFF0F5",
    next: "note",
  },
  {
    id: "print", label: "Print receipt",      desc: "Print the current receipt",
    Icon: Printer,   color: "#3B63F3",  bg: "#EDF3FF",
    send: "Print the receipt",
  },
];

const TREE = {
  root: {
    options: [
      { label: "Add a coffee",                send: "Add a coffee" },
      { label: "Add a cappuccino",            send: "Add a cappuccino" },
      { label: "With custom price…",          next: "add_price" },
      { label: "Multiple items",              next: "add_multi" },
    ],
  },
  add: {
    message: "What would you like to add?",
    options: [
      { label: "A coffee",                    send: "Add a coffee" },
      { label: "A cappuccino",                send: "Add a cappuccino" },
      { label: "With custom price…",          next: "add_price" },
      { label: "Multiple items",              next: "add_multi" },
      { label: "Something else — use voice 🎙", tip: true },
    ],
  },
  add_price: {
    message: "Item and price:",
    options: [
      { label: "Espresso for €2.50",          send: "Add an espresso for €2.50" },
      { label: "Sandwich for €5.90",          send: "Add a sandwich for €5.90" },
      { label: "Use voice 🎙",                tip: true },
    ],
  },
  add_multi: {
    message: "How many?",
    options: [
      { label: "2 cappuccinos",               send: "Add two cappuccinos" },
      { label: "3 coffees",                   send: "Add three coffees" },
      { label: "Use voice 🎙",                tip: true },
    ],
  },
  edit: {
    message: "What to change?",
    options: [
      { label: "Change a price",              next: "edit_price" },
      { label: "Change a quantity",           next: "edit_qty" },
    ],
  },
  edit_price: {
    message: "Which item and price?",
    options: [
      { label: "Cappuccino → €4",             send: "Change cappuccino price to €4" },
      { label: "Coffee → €3",                 send: "Change coffee price to €3" },
      { label: "Use voice 🎙",                tip: true },
    ],
  },
  edit_qty: {
    message: "Which item and qty?",
    options: [
      { label: "2× cappuccino",               send: "Set cappuccino quantity to 2" },
      { label: "3× coffee",                   send: "Set coffee quantity to 3" },
      { label: "Use voice 🎙",                tip: true },
    ],
  },
  remove: {
    message: "Which item?",
    options: [
      { label: "The coffee",                  send: "Remove the coffee" },
      { label: "The cappuccino",              send: "Remove the cappuccino" },
      { label: "The last item",               send: "Remove the last item" },
      { label: "All items",                   send: "Remove all items" },
      { label: "Use voice 🎙",                tip: true },
    ],
  },
  totals: {
    message: "What to change?",
    options: [
      { label: "Add a discount",              next: "discount" },
      { label: "Remove discount",             send: "Remove the discount" },
      { label: "Override total",              next: "override" },
      { label: "Clear total override",        send: "Clear the total override" },
      { label: "Change tax rate",             next: "tax" },
    ],
  },
  discount: {
    message: "How much discount?",
    options: [
      { label: "5%",   send: "Add a 5% discount" },
      { label: "10%",  send: "Add a 10% discount" },
      { label: "15%",  send: "Add a 15% discount" },
      { label: "20%",  send: "Add a 20% discount" },
    ],
  },
  override: {
    message: "Set total to:",
    options: [
      { label: "€10",  send: "Set total to €10" },
      { label: "€15",  send: "Set total to €15" },
      { label: "€20",  send: "Set total to €20" },
      { label: "Use voice 🎙", tip: true },
    ],
  },
  tax: {
    message: "New tax rate:",
    options: [
      { label: "7%",   send: "Change tax to 7%" },
      { label: "10%",  send: "Change tax to 10%" },
      { label: "19%",  send: "Change tax to 19%" },
    ],
  },
  customer: {
    message: "Customer name?",
    options: [
      { label: "Alex",   send: "Set customer name to Alex" },
      { label: "Maria",  send: "Set customer name to Maria" },
      { label: "Guest",  send: "Set customer name to Guest" },
      { label: "Use voice 🎙", tip: true },
    ],
  },
  note: {
    message: "What to change?",
    options: [
      { label: "Add a thank-you note",        send: "Add a thank you note" },
      { label: "Update promo message",        next: "promo" },
      { label: "Use voice 🎙",                tip: true },
    ],
  },
  promo: {
    message: "Choose promo message:",
    options: [
      { label: "Fast & reliable printing",    send: "Set promo message to: Fast and reliable printing" },
      { label: "Ask about upgrading",         send: "Set promo message to: Ask us about upgrading" },
      { label: "Use voice 🎙",                tip: true },
    ],
  },
  done: {
    message: "Done! Anything else?",
    options: [
      { label: "➕ Add another item",          next: "add" },
      { label: "✏️ Edit something",            next: "edit" },
      { label: "🗑 Remove an item",            next: "remove" },
      { label: "💶 Discounts & totals",        next: "totals" },
      { label: "🖨 Print now",                 send: "Print the receipt" },
      { label: "✅ That's all",                next: "root_reset" },
    ],
  },
  print: {
    message: "Ready to print?",
    options: [
      { label: "Yes — print now",             send: "Print the receipt" },
      { label: "Check printer status",        send: "Is the printer connected?" },
    ],
  },
};

function ChatView({ messages, lastIsAssistant, examples, onSuggest, setStepKey, setBreadcrumb }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const ACTIONS = [
    { label: "➕ Add item",    next: "add" },
    { label: "✏️ Edit item",   next: "edit" },
    { label: "🗑 Remove item", next: "remove" },
    { label: "💶 Totals",      next: "totals" },
    { label: "👤 Customer",    next: "customer" },
    { label: "🖨 Print",       send: "Print the receipt" },
  ];

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>

      {/* Messages — taller, scrollable, snaps to bottom */}
      <div style={{
        display: "flex", flexDirection: "column", gap: 8,
        maxHeight: 300, overflowY: "auto",
        padding: "2px 0",
      }} className="scrollbar-thin">
        {messages.slice(-10).map((m, i) => (
          <div key={i} style={{ textAlign: m.role === "user" ? "right" : "left" }}>
            <span style={{
              display: "inline-block", maxWidth: "90%",
              borderRadius: m.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
              padding: "9px 13px", fontSize: 13, lineHeight: 1.45,
              background: m.role === "user"
                ? "linear-gradient(135deg, #5B4CF0, #4F63F5)"
                : "rgba(255,255,255,0.92)",
              color: m.role === "user" ? "white" : "#242A40",
              border: m.role === "user" ? "none" : "1px solid #E8EAF4",
              boxShadow: "0 3px 10px rgba(55,49,120,0.07)",
              fontWeight: m.role === "user" ? 500 : 400,
            }}>
              {m.text}
            </span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* What next buttons */}
      {lastIsAssistant && (
        <div>
          <p style={{ fontSize: 11, color: "#98A1B5", fontWeight: 600, marginBottom: 7,
            textTransform: "uppercase", letterSpacing: "0.5px" }}>What next?</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
            {ACTIONS.map((opt, i) => (
              <button key={i}
                onClick={() => {
                  if (opt.send) { onSuggest(opt.send); return; }
                  setStepKey(opt.next); setBreadcrumb([]);
                }}
                style={{
                  borderRadius: 10, border: "1px solid #E8EAF4",
                  background: "rgba(255,255,255,0.9)", color: "#2D3450",
                  fontSize: 12, padding: "7px 9px", cursor: "pointer",
                  transition: "all 180ms ease", fontFamily: "inherit", fontWeight: 600,
                  textAlign: "left", minHeight: 34,
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(91,76,240,0.35)"; e.currentTarget.style.background = "#F4F2FF"; e.currentTarget.style.color = "#5B4CF0"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#E8EAF4"; e.currentTarget.style.background = "rgba(255,255,255,0.9)"; e.currentTarget.style.color = "#2D3450"; }}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Try saying phrases */}
      {examples.length > 0 && (
        <div>
          <p style={{ fontSize: 11, color: "#98A1B5", fontWeight: 600, marginBottom: 6,
            textTransform: "uppercase", letterSpacing: "0.5px" }}>Try saying…</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {examples.slice(0, 6).map((ex, i) => (
              <button key={i}
                onClick={() => onSuggest(ex)}
                style={{
                  borderRadius: 999, border: "1px solid #E8EAF4",
                  background: "#F4F2FF", color: "#5548D9",
                  fontSize: 11, padding: "5px 10px", cursor: "pointer",
                  fontFamily: "inherit", fontWeight: 600,
                  transition: "all 150ms ease",
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "#ECE9FF"; e.currentTarget.style.borderColor = "#C5BFFF"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "#F4F2FF"; e.currentTarget.style.borderColor = "#E8EAF4"; }}>
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AIResponseBubble({ messages, onSuggest, receipt, settings }) {
  const [stepKey, setStepKey] = useState(null); // null = show action grid
  const [breadcrumb, setBreadcrumb] = useState([]);

  function goTo(key) {
    setBreadcrumb(b => [...b, stepKey]);
    setStepKey(key);
  }

  function goBack() {
    const prev = breadcrumb[breadcrumb.length - 1];
    setBreadcrumb(b => b.slice(0, -1));
    setStepKey(prev ?? null);
  }

  function handleOption(opt) {
    if (opt.tip) return;
    if (opt.send) {
      onSuggest(opt.send);
      setBreadcrumb([]);
      setStepKey(opt.send.toLowerCase().includes("print") ? null : "done");
      return;
    }
    if (opt.next === "root_reset") { setStepKey(null); setBreadcrumb([]); return; }
    if (opt.next) goTo(opt.next);
  }

  // ── Chat mode (after messages) ──────────────────────────────────────────────
  if (messages.length > 0 && stepKey === null) {
    const lastIsAssistant = messages[messages.length - 1]?.role === "assistant";
    const examples = settings?.voiceExamples || [];

    return (
      <ChatView
        messages={messages}
        lastIsAssistant={lastIsAssistant}
        examples={examples}
        sending={false}
        onSuggest={onSuggest}
        setStepKey={setStepKey}
        setBreadcrumb={setBreadcrumb}
      />
    );
  }

  // ── Action grid (initial state) ─────────────────────────────────────────────
  if (stepKey === null) {
    return (
      <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 0 }}>
        {/* Panel title */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 750, color: "#171B34" }}>Quick Actions</span>
          <Sparkles size={16} color="#5B4CF0" strokeWidth={1.8} />
        </div>

        {/* Action cards — 2 columns */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
          {ACTIONS.map((action) => (
            <button key={action.id}
              onClick={() => action.send ? handleOption({ send: action.send }) : goTo(action.next)}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                minHeight: 44, width: "100%",
                padding: "7px 8px", borderRadius: 12,
                background: "rgba(255,255,255,0.92)",
                border: "1px solid #ECEEF5",
                boxShadow: "0 2px 8px rgba(55,49,120,0.04)",
                cursor: "pointer",
                transition: "all 180ms ease",
                textAlign: "left", fontFamily: "inherit",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = "rgba(91,76,240,0.28)";
                e.currentTarget.style.boxShadow = "0 6px 16px rgba(55,49,120,0.10)";
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = "#ECEEF5";
                e.currentTarget.style.boxShadow = "0 2px 8px rgba(55,49,120,0.04)";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              <div style={{
                width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                background: action.bg,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <action.Icon size={15} color={action.color} strokeWidth={2} />
              </div>
              <div style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#20263D", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{action.label}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ── Sub-step tree ────────────────────────────────────────────────────────────
  // Build dynamic step from live receipt items
  const lines = receipt?.lines || [];

  let step;
  if (stepKey === "edit" && lines.length > 0) {
    step = {
      message: "Which item to edit?",
      options: [
        ...lines.map(l => ({
          label: `${l.qty > 1 ? l.qty + "× " : ""}${l.name}`,
          next: `edit_item_${l.id}`,
        })),
        { label: "Customer name", next: "customer" },
        { label: "Discount / totals", next: "totals" },
      ],
    };
  } else if (stepKey === "remove" && lines.length > 0) {
    step = {
      message: "Which item to remove?",
      options: [
        ...lines.map(l => ({
          label: `${l.qty > 1 ? l.qty + "× " : ""}${l.name}`,
          send: `Remove ${l.name}`,
        })),
        { label: "All items", send: "Remove all items" },
      ],
    };
  } else if (stepKey?.startsWith("edit_item_")) {
    const id = stepKey.replace("edit_item_", "");
    const item = lines.find(l => l.id === id);
    step = item ? {
      message: `Edit ${item.name}:`,
      options: [
        { label: "Change price…", next: `edit_price_${id}` },
        { label: "Change quantity…", next: `edit_qty_${id}` },
        { label: "Remove it", send: `Remove ${item.name}` },
      ],
    } : TREE.edit;
  } else if (stepKey?.startsWith("edit_price_")) {
    const id = stepKey.replace("edit_price_", "");
    const item = lines.find(l => l.id === id);
    step = item ? {
      message: `New price for ${item.name}?`,
      options: [
        { label: `€2.50`, send: `Change ${item.name} price to 2.50` },
        { label: `€3.00`, send: `Change ${item.name} price to 3.00` },
        { label: `€3.50`, send: `Change ${item.name} price to 3.50` },
        { label: `€4.00`, send: `Change ${item.name} price to 4.00` },
        { label: `€4.50`, send: `Change ${item.name} price to 4.50` },
        { label: `€5.00`, send: `Change ${item.name} price to 5.00` },
        { label: "Use voice 🎙", tip: true },
      ],
    } : TREE.edit;
  } else if (stepKey?.startsWith("edit_qty_")) {
    const id = stepKey.replace("edit_qty_", "");
    const item = lines.find(l => l.id === id);
    step = item ? {
      message: `New quantity for ${item.name}?`,
      options: [
        { label: "×1", send: `Set ${item.name} quantity to 1` },
        { label: "×2", send: `Set ${item.name} quantity to 2` },
        { label: "×3", send: `Set ${item.name} quantity to 3` },
        { label: "×4", send: `Set ${item.name} quantity to 4` },
        { label: "Remove", send: `Remove ${item.name}` },
      ],
    } : TREE.edit;
  } else {
    step = TREE[stepKey] || TREE.done;
  }

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 0 }}>
      {/* Back button */}
      <button onClick={goBack}
        style={{
          display: "flex", alignItems: "center", gap: 6,
          background: "none", border: "none", cursor: "pointer",
          color: "#98A1B5", fontSize: 13, fontWeight: 600, fontFamily: "inherit",
          marginBottom: 14, padding: 0, transition: "color 150ms",
        }}
        onMouseEnter={e => e.currentTarget.style.color = "#5B4CF0"}
        onMouseLeave={e => e.currentTarget.style.color = "#98A1B5"}>
        ← Back
      </button>

      {/* Bot bubble */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 16 }}>
        <div style={{
          width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
          background: "linear-gradient(135deg, #5B4CF0, #745AF5)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Sparkles size={16} color="white" strokeWidth={2} />
        </div>
        <div style={{
          background: "rgba(255,255,255,0.92)", border: "1px solid #E8EAF4",
          borderRadius: "16px 16px 16px 4px",
          padding: "10px 14px", fontSize: 14, fontWeight: 500, color: "#242A40",
          boxShadow: "0 4px 12px rgba(55,49,120,0.06)",
        }}>
          {step.message || "What would you like to do?"}
        </div>
      </div>

      {/* Options */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {step.options.map((opt, i) => (
          <button key={i} onClick={() => handleOption(opt)}
            style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "11px 14px", borderRadius: 12,
              border: opt.tip ? "1px dashed #D8DAE8" : "1px solid #E8EAF4",
              background: opt.tip ? "transparent" : "rgba(255,255,255,0.9)",
              color: opt.tip ? "#98A1B5" : "#2D3450",
              fontSize: 13.5, fontWeight: opt.tip ? 400 : 600,
              fontStyle: opt.tip ? "italic" : "normal",
              cursor: opt.tip ? "default" : "pointer",
              transition: "all 180ms ease", fontFamily: "inherit",
              textAlign: "left",
            }}
            onMouseEnter={e => { if (!opt.tip) { e.currentTarget.style.borderColor = "rgba(91,76,240,0.35)"; e.currentTarget.style.background = "#F4F2FF"; e.currentTarget.style.color = "#5B4CF0"; } }}
            onMouseLeave={e => { if (!opt.tip) { e.currentTarget.style.borderColor = "#E8EAF4"; e.currentTarget.style.background = "rgba(255,255,255,0.9)"; e.currentTarget.style.color = "#2D3450"; } }}
          >
            <span>{opt.label}</span>
            {!opt.tip && opt.next && <ChevronRight size={15} color="#C0C4D0" strokeWidth={2} />}
          </button>
        ))}
      </div>
    </div>
  );
}
