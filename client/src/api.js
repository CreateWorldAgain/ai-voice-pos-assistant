const BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const getState = () => request("/state");

export const saveReceipt = (receipt) =>
  request("/receipt", { method: "PUT", body: JSON.stringify({ receipt }) });

export const resetReceipt = () => request("/receipt/reset", { method: "POST" });

export const sendAgentMessage = (payload) =>
  request("/agent", { method: "POST", body: JSON.stringify(payload) });

export const printReceipt = (receipt) =>
  request("/print", { method: "POST", body: JSON.stringify({ receipt }) });

export const getPrinterStatus = () => request("/printer/status");

export const updatePrinterConfig = (config) =>
  request("/printer/config", { method: "POST", body: JSON.stringify(config) });

export const getManagement = () => request("/management");

export const saveManagement = (payload) =>
  request("/management", { method: "PUT", body: JSON.stringify(payload) });

export const getKnownItems = () => request("/known-items");
export const forgetItem = (key) =>
  request(`/known-items/${encodeURIComponent(key)}`, { method: "DELETE" });
