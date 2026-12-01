# Dev/build image for mara-spielt. Host needs only Docker + git.
# Playwright base ships a current Node and Chromium with system deps.
FROM mcr.microsoft.com/playwright:v1.65.1-noble

RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-pip python3-venv ffmpeg \
 && rm -rf /var/lib/apt/lists/*

COPY scripts/requirements.txt /tmp/requirements.txt
RUN python3 -m venv /opt/venv && /opt/venv/bin/pip install --no-cache-dir -r /tmp/requirements.txt
ENV PATH=/opt/venv/bin:$PATH

# German Piper voice (Thorsten, medium). See README for licence.
ARG VOICE_BASE=https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/de/de_DE/thorsten/medium
RUN mkdir -p /opt/voices \
 && curl -fsSL -o /opt/voices/de_DE-thorsten-medium.onnx "$VOICE_BASE/de_DE-thorsten-medium.onnx" \
 && curl -fsSL -o /opt/voices/de_DE-thorsten-medium.onnx.json "$VOICE_BASE/de_DE-thorsten-medium.onnx.json"
ENV PIPER_VOICE_DIR=/opt/voices

# Pre-create so the named node_modules volume is writable by the non-root host uid.
RUN mkdir -p /app/node_modules && chmod 777 /app/node_modules
WORKDIR /app
