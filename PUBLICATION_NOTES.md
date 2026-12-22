# AI Voice POS Assistant — publication notes

This repository contains a demonstration of an AI-powered voice receipt editor with a React/Vite frontend, Node.js backend, optional local Ollama model, optional Anthropic API, and ESC/POS network printing.

## Quick start

1. Install Node.js 20+ and npm.
2. In `server`, copy `.env.example` to `.env`. Never commit `.env`.
3. Set `MODEL_PROVIDER=ollama` and install/start Ollama with the configured model, or set `MODEL_PROVIDER=anthropic` and provide your own API key.
4. Run `npm install` and `npm run dev` in `server`.
5. Run `npm install` and `npm run dev` in `client`.
6. Open the Vite URL shown in the terminal. The default printer mode is simulated.

Optional Kokoro TTS requires Python dependencies and model assets that are **not included** in this source archive; see `README.md` for fallback behavior.

## Security and scope

- This distribution intentionally omits API keys, `.env`, local state, dependencies, generated builds, and large third-party model files.
- USB and Bluetooth pairing are UI demonstrations; network ESC/POS is the implemented printing route.
- Do not use a production printer or real customer data without testing and authorization.

## Licensing / ownership

**No open-source license has been assigned yet.** The author must confirm ownership and permission to publish the code, including any employer-related intellectual property, before adding a license or publishing it publicly.

## GitHub

Upload the extracted files into the repository root, not the ZIP file itself.
