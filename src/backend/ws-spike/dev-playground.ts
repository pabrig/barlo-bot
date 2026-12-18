export function renderWsSpikeDevPlaygroundHtml(): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Barlo WS spike — prueba en navegador</title>
  <style>
    :root { color-scheme: dark; font-family: ui-monospace, monospace; }
    body { margin: 0; padding: 1.5rem; background: #0a0a0a; color: #d4d4d4; max-width: 42rem; }
    h1 { font-size: 1.1rem; color: #57ff57; font-weight: 600; }
    p { line-height: 1.5; color: #a3a3a3; font-size: 0.9rem; }
    code { color: #93c5fd; }
    label { display: block; margin: 1rem 0 0.35rem; font-size: 0.8rem; color: #737373; }
    input { width: 100%; box-sizing: border-box; padding: 0.5rem 0.65rem; border-radius: 0.5rem;
      border: 1px solid #333; background: #111; color: #eee; }
    .row { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 1rem; }
    button { padding: 0.5rem 1rem; border-radius: 0.5rem; border: 1px solid #444; background: #1e1b4b;
      color: #e0e7ff; cursor: pointer; font: inherit; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    #log { margin-top: 1rem; padding: 0.75rem; min-height: 8rem; max-height: 16rem; overflow: auto;
      border-radius: 0.5rem; border: 1px solid #262626; background: #050505; font-size: 0.75rem;
      white-space: pre-wrap; color: #57ff57; }
    .warn { color: #fbbf24; }
  </style>
</head>
<body>
  <h1>Barlo WebSocket spike</h1>
  <p class="warn">No uses <code>ws://…</code> en la barra del navegador: no abre (ERR_UNKNOWN_URL_SCHEME).</p>
  <p>Abrí esta página con <code>http://127.0.0.1:8765/</code> y conectá desde acá, o usá <strong>Barlo Studio</strong>
  (<code>npm run studio:dev</code> → Conectar live preview).</p>
  <label>Token (opcional; mismo que <code>BARLO_WS_TOKEN</code>)</label>
  <input id="token" type="password" autocomplete="off" placeholder="vacío si el servidor no exige token" />
  <div class="row">
    <button type="button" id="btnConnect">Conectar WebSocket</button>
    <button type="button" id="btnListen" disabled>Enviar listen</button>
    <button type="button" id="btnClose" disabled>Cerrar</button>
  </div>
  <pre id="log"></pre>
  <script>
    const logEl = document.getElementById('log');
    const tokenEl = document.getElementById('token');
    const btnConnect = document.getElementById('btnConnect');
    const btnListen = document.getElementById('btnListen');
    const btnClose = document.getElementById('btnClose');
    let ws = null;
    let sessionId = null;

    const qToken = new URLSearchParams(location.search).get('token');
    if (qToken) tokenEl.value = qToken;

    function log(line) {
      logEl.textContent += line + '\\n';
      logEl.scrollTop = logEl.scrollHeight;
    }

    function wsUrl() {
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const t = tokenEl.value.trim();
      const base = proto + '//' + location.host + location.pathname;
      return t ? base + '?token=' + encodeURIComponent(t) : base;
    }

    const hello = {
      type: 'hello', version: 1, transport: 'websocket',
      audio_params: { format: 'opus', sample_rate: 16000, channels: 1, frame_duration: 60 }
    };

    btnConnect.onclick = () => {
      if (ws) ws.close();
      log('→ conectando ' + wsUrl());
      ws = new WebSocket(wsUrl());
      btnConnect.disabled = true;
      ws.onopen = () => {
        log('✓ abierto; enviando hello');
        ws.send(JSON.stringify(hello));
        btnClose.disabled = false;
      };
      ws.onmessage = (ev) => {
        log('← ' + ev.data);
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'hello' && msg.session_id) {
            sessionId = msg.session_id;
            btnListen.disabled = false;
            ws.send(JSON.stringify({ session_id: sessionId, type: 'listen', state: 'start', mode: 'manual' }));
            log('→ listen start');
          }
        } catch (_) {}
      };
      ws.onerror = () => log('✗ error (¿token incorrecto o servidor apagado?)');
      ws.onclose = () => {
        log('cerrado');
        btnConnect.disabled = false;
        btnListen.disabled = true;
        btnClose.disabled = true;
        ws = null;
        sessionId = null;
      };
    };

    btnListen.onclick = () => {
      if (!ws || !sessionId) return;
      ws.send(JSON.stringify({ session_id: sessionId, type: 'listen', state: 'start', mode: 'manual' }));
      log('→ listen start');
    };

    btnClose.onclick = () => { if (ws) ws.close(); };
  </script>
</body>
</html>`;
}