import { useState } from "react";
import { saveManagement } from "../api.js";

export default function ManagementPage({ template, settings, onSaved }) {
  const [form, setForm] = useState({
    businessName: template.businessName,
    tagline: template.tagline || "",
    printerModel: template.printerModel,
    printerBenefit: template.printerBenefit,
    discountPercent: template.discountPercent,
    taxRatePercent: template.taxRatePercent,
    promoMessage: template.promoMessage,
    note: template.note,
    welcomeMessage: settings.welcomeMessage,
    printSuccessTemplate: settings.printSuccessTemplate,
    defaultLinePrice: settings.defaultLinePrice,
    voiceExamplesText: settings.voiceExamples.join("\n"),
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const result = await saveManagement({
        template: {
          businessName: form.businessName,
          tagline: form.tagline,
          printerModel: form.printerModel,
          printerBenefit: form.printerBenefit,
          discountPercent: Number(form.discountPercent),
          taxRatePercent: Number(form.taxRatePercent),
          promoMessage: form.promoMessage,
          note: form.note,
        },
        settings: {
          welcomeMessage: form.welcomeMessage,
          printSuccessTemplate: form.printSuccessTemplate,
          defaultLinePrice: Number(form.defaultLinePrice),
          voiceExamples: form.voiceExamplesText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
        },
      });
      onSaved(result);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-md mx-auto space-y-5">
        <h2 className="text-lg font-semibold">Management</h2>
        <p className="text-sm text-ink-soft -mt-3">
          Changes apply to new receipts (use Reset Receipt on the main screen to load them
          into the current one).
        </p>

        <Field label="Business name" value={form.businessName} onChange={(v) => set("businessName", v)} />
        <Field label="Tagline (shown under business name on receipt)" value={form.tagline} onChange={(v) => set("tagline", v)} placeholder="e.g. ✨ NEW Printer — WOW Experience!" />
        <Field label="Promoted printer model" value={form.printerModel} onChange={(v) => set("printerModel", v)} />
        <Field
          label="Printer benefit message"
          value={form.printerBenefit}
          onChange={(v) => set("printerBenefit", v)}
          textarea
        />

        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Default discount %"
            value={form.discountPercent}
            onChange={(v) => set("discountPercent", v)}
            type="number"
          />
          <Field
            label="Default tax %"
            value={form.taxRatePercent}
            onChange={(v) => set("taxRatePercent", v)}
            type="number"
          />
        </div>

        <Field
          label="Default demo price for un-priced voice items (€)"
          value={form.defaultLinePrice}
          onChange={(v) => set("defaultLinePrice", v)}
          type="number"
        />

        <Field label="Default thank-you note" value={form.note} onChange={(v) => set("note", v)} />
        <Field label="Default promo message" value={form.promoMessage} onChange={(v) => set("promoMessage", v)} />
        <Field label="AI welcome message" value={form.welcomeMessage} onChange={(v) => set("welcomeMessage", v)} textarea />
        <Field
          label="Print success message (use {printerModel})"
          value={form.printSuccessTemplate}
          onChange={(v) => set("printSuccessTemplate", v)}
          textarea
        />
        <Field
          label="Voice command examples (one per line)"
          value={form.voiceExamplesText}
          onChange={(v) => set("voiceExamplesText", v)}
          textarea
          rows={6}
        />

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full rounded-xl bg-ai text-white py-3 text-sm font-semibold disabled:opacity-50"
        >
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", textarea = false, rows = 2, placeholder = "" }) {
  return (
    <div>
      <label className="block text-sm text-ink-soft mb-1">{label}</label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={rows}
          className="w-full rounded-lg border border-hairline px-3 py-2 text-sm resize-none"
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-hairline px-3 py-2 text-sm"
        />
      )}
    </div>
  );
}
