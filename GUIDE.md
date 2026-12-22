# Citizen Voice Print Demo — Installation & User Guide

## What is this?

A web-based AI voice assistant for editing and printing receipts with Citizen thermal printers.  
You speak (or type) your order — "My name is Maria, add two cappuccinos" — and it updates the receipt live. When ready, print to any network, USB, or Bluetooth Citizen printer.

---

## Requirements

| What | Version | Where to get |
|---|---|---|
| Node.js | 20 LTS or newer | https://nodejs.org → Download LTS |
| npm | comes with Node | — |
| Ollama (optional, for AI) | latest | https://ollama.com |
| ngrok (optional, for sharing) | latest | https://ngrok.com |

---

## Installation

### 1. Install Node.js

**Windows:**
1. Go to https://nodejs.org
2. Download the **LTS** installer (`.msi` file)
3. Run it, accept defaults, click Next through all steps
4. Open **PowerShell** and verify:
   ```
   node --version
   npm --version
   ```
   Both should print a version number like `v20.x.x`

**Mac:**
```bash
# Option A — direct download from nodejs.org (recommended)
# Option B — via Homebrew
brew install node
```

---

### 2. Unzip the project

**Windows:**
1. Right-click `citizen-voice-demo-YYYYMMDD.zip`
2. Select **Extract All...**
3. Choose a location, e.g. `C:\Users\YourName\Desktop\citizen-voice-demo`
4. Click Extract

**Mac:**
Double-click the zip — it extracts automatically.

---

### 3. Install dependencies

Open **PowerShell** (Windows) or **Terminal** (Mac) and navigate to the project:

**Windows:**
```powershell
cd C:\Users\YourName\Desktop\citizen-voice-demo\server
npm install
```

**Mac:**
```bash
cd ~/Desktop/citizen-voice-demo/server
npm install
```

> **SAP network users (Windows/Mac):** If npm fails with a registry error, the `.npmrc` file in the server folder already points to the public registry. If it still fails, run:
> ```
> npm install --registry https://registry.npmjs.org
> ```

---

### 4. Configure the server

Open `server/.env` in any text editor (Notepad on Windows, TextEdit on Mac, or VS Code).

Key settings to check:

```env
PORT=4100                          # Port the server runs on
SIMULATE_PRINTER=true              # true = no real printer needed (for testing)
PRINTER_IP=192.168.x.x             # Your printer's IP address
PRINTER_PORT=9100                  # Usually 9100 for Citizen printers
STORE_NAME=Your Cafe Name          # Appears on receipts
TAX_RATE=19                        # VAT percentage
MODEL_PROVIDER=ollama              # "ollama" (free, local) or "anthropic" (cloud)
```

---

### 5. Install Ollama (AI — free, runs locally)

Ollama runs the AI model on your own computer — no internet or API key needed after setup.

**Windows:**
1. Go to https://ollama.com
2. Download and run the Windows installer
3. After install, open PowerShell and run:
   ```powershell
   ollama pull llama3.1
   ```
   This downloads the AI model (~4.7 GB). Do this once.
4. Ollama runs automatically as a background service after install.

**Mac:**
```bash
brew install ollama
ollama serve &        # start in background
ollama pull llama3.1
```

> **Alternative — use Anthropic Claude (cloud):**  
> If you prefer not to install Ollama, set `MODEL_PROVIDER=anthropic` in `.env` and add your API key:
> ```
> ANTHROPIC_API_KEY=sk-ant-...
> ```
> Get a key at https://console.anthropic.com (API usage is billed separately).

---

### 6. Start the server

**Windows (PowerShell):**
```powershell
cd C:\Users\YourName\Desktop\citizen-voice-demo\server
node src/index.js
```

**Mac:**
```bash
cd ~/Desktop/citizen-voice-demo/server
node src/index.js
```

You should see:
```
Voice-printing demo server listening on http://localhost:4100
Printer mode: SIMULATED
```

Open **http://localhost:4100** in Chrome or Edge. The app loads.

> **To keep it running in the background on Windows**, use:
> ```powershell
> Start-Process node -ArgumentList "src/index.js" -WorkingDirectory . -WindowStyle Hidden
> ```

---

## Accessing from other devices (phone, tablet)

There are two ways to share the app with other devices on your network or over the internet.

---

### Option A — Same Wi-Fi (local network)

1. Find your computer's local IP address:
   - **Windows:** Open PowerShell → `ipconfig` → look for `IPv4 Address` under your Wi-Fi adapter
   - **Mac:** System Settings → Network → Wi-Fi → shows your IP, e.g. `192.168.2.93`

2. On your phone or tablet, open Chrome and go to:
   ```
   http://192.168.2.93:4100
   ```
   Replace `192.168.2.93` with your actual IP.

3. **Microphone note:** Voice input requires HTTPS or localhost.  
   On the same local network over plain HTTP, the mic may not work on mobile.  
   Use ngrok (Option B below) for full voice support on other devices.

---

### Option B — ngrok (share over internet, HTTPS, voice works everywhere)

ngrok creates a secure public URL that tunnels to your local server. Anyone with the URL can access the app from anywhere.

**Step 1 — Install ngrok:**

- **Windows:** Go to https://ngrok.com/download, download the `.exe`, place it anywhere (e.g. `C:\ngrok\ngrok.exe`)
- **Mac:** `brew install ngrok`

**Step 2 — Create a free account:**
1. Sign up at https://dashboard.ngrok.com/signup
2. After login, go to https://dashboard.ngrok.com/get-started/your-authtoken
3. Copy your auth token

**Step 3 — Authenticate ngrok:**

**Windows:**
```powershell
C:\ngrok\ngrok.exe config add-authtoken YOUR_TOKEN_HERE
```

**Mac:**
```bash
ngrok config add-authtoken YOUR_TOKEN_HERE
```

**Step 4 — Start the tunnel:**

Make sure the server is already running (step 6 above), then in a **new** terminal window:

**Windows:**
```powershell
C:\ngrok\ngrok.exe http 4100
```

**Mac:**
```bash
ngrok http 4100
```

You'll see output like:
```
Forwarding    https://abc123.ngrok-free.app -> http://localhost:4100
```

Share `https://abc123.ngrok-free.app` with anyone — it works on phones, tablets, other computers. Voice input works because it's HTTPS.

> **Important:** The ngrok URL changes every time you restart ngrok (on the free plan). Start ngrok once per session and share the URL fresh each time.

---

## Using the app

### Main screen

| Area | What it does |
|---|---|
| **Left panel** | Quick action buttons + conversation history |
| **Center** | Voice microphone orb |
| **Right** | Live receipt preview |
| **Bottom bar** | Order summary (items, total, tax, customer) |

---

### Voice commands

Tap the microphone orb and speak naturally. Examples:

| Say this | What happens |
|---|---|
| "My name is Maria" | Sets customer name |
| "Add a cappuccino" | Adds 1× Cappuccino to receipt |
| "Two lattes and a croissant" | Adds 2× Latte + 1× Croissant |
| "My name is Alex and I want a coffee" | Sets name + adds Coffee |
| "Add 10% discount" | Applies 10% discount |
| "Remove the cappuccino" | Removes that item |
| "Change latte price to €4" | Updates the price |
| "Print the receipt" | Sends to printer (if connected) |
| "Set customer name to Guest" | Updates name |
| "Change tax to 7%" | Updates tax rate |

### Button navigation

Use the **Quick Actions** panel on the left when voice isn't convenient:
- **➕ Add item** → pick item → pick quantity
- **✏️ Edit item** → pick item from receipt → change price or quantity
- **🗑 Remove item** → pick item to delete
- **💶 Totals** → discount, tax, override total
- **👤 Customer** → set customer name
- **🖨 Print** → send to printer

---

### Printer settings

Click the **Printer** tab in the top navigation.

| Connection | When to use |
|---|---|
| **Network** | Printer connected via Wi-Fi or Ethernet — enter its IP + port (9100) |
| **USB** | Printer connected via USB cable — enter the device path |
| **Bluetooth** | Printer paired via Bluetooth — enter the serial port |

**Simulate toggle** — when ON (orange), print jobs are shown in the server terminal instead of sent to a real printer. Good for testing.

**Test Print** — sends a test receipt to verify the connection.

---

### Management

Click the **Manage** tab (pencil icon) to:
- Change business name, tagline, tax rate
- Edit the QR code URL on receipts
- Change the welcome message and voice example phrases
- Update the receipt note and promo message

---

## Printer setup (Citizen CT-S / CT-E series)

1. Connect the printer to your Wi-Fi network (use the printer's network setup utility or front panel)
2. Print a test page from the printer — it will show its IP address
3. In the app, go to **Printer** → select **Network** → enter that IP and port `9100`
4. Turn off **Simulate** toggle
5. Click **Connect** — status should show **Connected**
6. Click **Test Print** to verify

For **USB:** plug in the cable, then:
- **Windows:** Device Manager → Ports → note the port name (e.g. `COM3` or `USB001`)
- **Mac:** run `ls /dev/tty.Citizen*` in Terminal after plugging in
- Enter the path in the USB field in the app

---

## Stopping the app

In the terminal running the server, press **Ctrl + C**.

To also stop ngrok, press **Ctrl + C** in that terminal window too.

---

## Troubleshooting

| Problem | Solution |
|---|---|
| `npm install` fails with registry error | Run `npm install --registry https://registry.npmjs.org` |
| Page doesn't load | Make sure the server is running and you're using the right port (4100) |
| Voice doesn't work on phone | Use ngrok (HTTPS) instead of local IP |
| AI doesn't respond / "Got it!" with no changes | Check Ollama is running: `ollama list` in terminal |
| Printer not connecting | Check IP address, port (9100), and that Simulate is OFF |
| ngrok URL stopped working | ngrok session expired — restart `ngrok http 4100` |
| Can't install Ollama | Use Anthropic API instead: set `MODEL_PROVIDER=anthropic` and add your API key |

---

## Quick start checklist

- [ ] Node.js installed
- [ ] Project unzipped
- [ ] `cd server && npm install` completed
- [ ] Ollama installed + `ollama pull llama3.1` done (or Anthropic API key set)
- [ ] `node src/index.js` running
- [ ] Opened `http://localhost:4100` in Chrome
- [ ] (Optional) ngrok running for sharing with other devices
