import { useState } from "react";

export default function ReceiptEditModal({ receipt, onSave, onClose }) {
  const [draft, setDraft] = useState(() => ({
    ...receipt,
    lines: receipt.lines.map((l) => ({ ...l })),
  }));

  function updateLine(id, patch) {
    setDraft((d) => ({
      ...d,
      lines: d.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }

  function removeLine(id) {
    setDraft((d) => ({ ...d, lines: d.lines.filter((l) => l.id !== id) }));
  }

  function addLine() {
    setDraft((d) => ({
      ...d,
      lines: [
        ...d.lines,
        { id: `l-${Date.now()}`, name: "New item", qty: 1, price: 0 },
      ],
    }));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-5 shadow-paper max-h-[85vh] overflow-y-auto scrollbar-thin">
        <h2 className="font-semibold text-lg mb-4">Edit receipt</h2>

        <label className="block text-sm text-ink-soft mb-1">Customer name</label>
        <input
          value={draft.customerName}
          onChange={(e) => setDraft((d) => ({ ...d, customerName: e.target.value }))}
          className="w-full rounded-lg border border-hairline px-3 py-2 mb-4 text-sm"
        />

        <p className="text-sm text-ink-soft mb-2">Items</p>
        <div className="space-y-2 mb-3">
          {draft.lines.map((l) => (
            <div key={l.id} className="flex gap-2 items-center">
              <input
                value={l.name}
                onChange={(e) => updateLine(l.id, { name: e.target.value })}
                className="flex-1 rounded-lg border border-hairline px-2 py-1.5 text-sm"
              />
              <input
                type="number"
                min="1"
                value={l.qty}
                onChange={(e) => updateLine(l.id, { qty: Number(e.target.value) })}
                className="w-16 rounded-lg border border-hairline px-2 py-1.5 text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={l.price}
                onChange={(e) => updateLine(l.id, { price: Number(e.target.value) })}
                className="w-20 rounded-lg border border-hairline px-2 py-1.5 text-sm"
              />
              <button
                onClick={() => removeLine(l.id)}
                className="text-void text-sm"
                aria-label={`Remove ${l.name}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <button onClick={addLine} className="text-sm text-ai-dark font-medium mb-4">
          + Add line
        </button>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-sm text-ink-soft mb-1">Discount %</label>
            <input
              type="number"
              value={draft.discountPercent}
              onChange={(e) =>
                setDraft((d) => ({ ...d, discountPercent: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-hairline px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm text-ink-soft mb-1">Tax %</label>
            <input
              type="number"
              value={draft.taxRatePercent}
              onChange={(e) =>
                setDraft((d) => ({ ...d, taxRatePercent: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-hairline px-3 py-2 text-sm"
            />
          </div>
        </div>

        <label className="block text-sm text-ink-soft mb-1">
          Total override (blank = computed automatically)
        </label>
        <input
          type="number"
          step="0.01"
          value={draft.totalOverride ?? ""}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              totalOverride: e.target.value === "" ? null : Number(e.target.value),
            }))
          }
          className="w-full rounded-lg border border-hairline px-3 py-2 mb-4 text-sm"
        />

        <label className="block text-sm text-ink-soft mb-1">Note / thank-you message</label>
        <input
          value={draft.note}
          onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
          className="w-full rounded-lg border border-hairline px-3 py-2 mb-4 text-sm"
        />

        <label className="block text-sm text-ink-soft mb-1">QR code URL</label>
        <input
          value={draft.qrText ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, qrText: e.target.value }))}
          placeholder="https://www.citizen-systems.com"
          className="w-full rounded-lg border border-hairline px-3 py-2 mb-4 text-sm font-mono"
        />

        <label className="block text-sm text-ink-soft mb-1">Promotional printer message</label>
        <input
          value={draft.promoMessage}
          onChange={(e) => setDraft((d) => ({ ...d, promoMessage: e.target.value }))}
          className="w-full rounded-lg border border-hairline px-3 py-2 mb-5 text-sm"
        />

        <div className="flex gap-2">
          <button
            onClick={() => onSave(draft)}
            className="flex-1 rounded-lg bg-ai text-white py-2 text-sm font-medium"
          >
            Save changes
          </button>
          <button onClick={onClose} className="flex-1 rounded-lg border border-hairline py-2 text-sm">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
