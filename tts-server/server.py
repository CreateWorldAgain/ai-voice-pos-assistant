#!/usr/bin/env python3
"""
Kokoro TTS server — near-human quality, fully offline.
Runs on port 5050. Called by the Node.js server to generate speech.

Usage:
  cd tts-server
  python3 server.py
"""
import io, sys, os
sys.path.insert(0, os.path.dirname(__file__))

from flask import Flask, request, send_file, jsonify
from kokoro_onnx import Kokoro
import soundfile as sf
import numpy as np

MODEL  = os.path.join(os.path.dirname(__file__), "kokoro-v1.0.int8.onnx")
VOICES = os.path.join(os.path.dirname(__file__), "voices-v1.0.bin")

print("Loading Kokoro model...", flush=True)
kokoro = Kokoro(MODEL, VOICES)
print("Kokoro ready.", flush=True)

app = Flask(__name__)

@app.route("/tts")
def tts():
    text  = request.args.get("text", "").strip()[:300]
    voice = request.args.get("voice", "af_heart")   # warm female voice
    speed = float(request.args.get("speed", "1.0"))
    lang  = request.args.get("lang", "en-us")

    if not text:
        return jsonify(error="text required"), 400

    try:
        samples, rate = kokoro.create(text, voice=voice, speed=speed, lang=lang)
        buf = io.BytesIO()
        sf.write(buf, samples, rate, format="WAV")
        buf.seek(0)
        return send_file(buf, mimetype="audio/wav", download_name="speech.wav")
    except Exception as e:
        return jsonify(error=str(e)), 500

@app.route("/voices")
def voices():
    return jsonify(voices=[
        {"id": "af_heart",  "name": "Heart (warm female, US)"},
        {"id": "af_bella",  "name": "Bella (female, US)"},
        {"id": "af_nicole", "name": "Nicole (female, US)"},
        {"id": "am_adam",   "name": "Adam (male, US)"},
        {"id": "bf_emma",   "name": "Emma (female, UK)"},
        {"id": "bm_george", "name": "George (male, UK)"},
    ])

@app.route("/health")
def health():
    return jsonify(ok=True)

if __name__ == "__main__":
    port = int(os.environ.get("TTS_PORT", 5050))
    print(f"Kokoro TTS server on http://localhost:{port}", flush=True)
    app.run(host="0.0.0.0", port=port, debug=False)
