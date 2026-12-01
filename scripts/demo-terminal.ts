import fs from 'node:fs';
import path from 'node:path';
import {
  AudioMock,
  DisplayMock,
  ProtocolClient,
  McpServer,
  DeviceStateMachine,
} from '../src/index.js';

const root = process.cwd();

function fixture(...segments: string[]): string {
  return fs.readFileSync(path.join(root, 'fixtures', ...segments), 'utf8');
}

function section(title: string): void {
  console.log(`\n── ${title} ${'─'.repeat(Math.max(0, 52 - title.length))}`);
}

async function main(): Promise<void> {
  console.log('Barlo-Bot · demo por terminal (software-first, sin ESP32)');
  console.log('Recorre mocks HAL → protocolo WS → MCP → máquina de estados.\n');

  section('1. HAL simulado (audio + display)');
  const audio = new AudioMock(16000, 1);
  const display = new DisplayMock(240, 240);
  audio.setVolume(72);
  const sample = fs.readFileSync(path.join(root, 'fixtures/audio/sample_16k_mono.raw'));
  audio.writeChunk(sample.subarray(0, 512));
  display.drawText('Hola, Barlo');
  display.setEmotion('happy');
  console.log('  volumen:', audio.getVolume());
  console.log('  chunks en cola:', audio.getQueueLength(), '| bytes:', audio.getTotalBytes());
  console.log('  display emoción:', display.getEmotion());
  console.log('  render log:', display.getRenderLog().map((e) => e.type).join(', '));

  section('2. Protocolo WebSocket (handshake simulado)');
  const protocol = new ProtocolClient();
  const helloRaw = fixture('protocol', 'hello_valid.json');
  const hello = protocol.parseMessage(helloRaw);
  console.log('  parse hello fixture → type:', hello.type, '| version:', hello.version);
  await protocol.connect('wss://simulated.xiaozhi.local/v1', { maxRetries: 2, simulateFailures: 1 });
  console.log('  connect (1 fallo simulado) → estado:', protocol.getState(), '| url:', protocol.getConnectionUrl());
  const listen = protocol.parseMessage(fixture('protocol', 'listen_valid.json'));
  console.log('  parse listen → state:', listen.state, '| mode:', listen.mode);
  const msgId = 'demo-session-001';
  console.log('  dedup', msgId, ':', protocol.isDuplicate(msgId) ? 'duplicado' : 'nuevo', '→', protocol.isDuplicate(msgId) ? 'duplicado' : 'nuevo');

  section('3. Servidor MCP (JSON-RPC 2.0)');
  const mcp = new McpServer();
  mcp.registerTool(
    'set_volume',
    'Ajusta el volumen del dispositivo simulado',
    { level: 'number' },
    (args) => ({ status: 'ok', volume: args.level })
  );
  const listRes = await mcp.handleJsonRpc(fixture('mcp', 'tools_list_request.json').trim());
  const tools = (listRes.result as { tools?: Array<{ name: string }> })?.tools ?? [];
  console.log('  tools/list →', tools.map((t) => t.name).join(', ') || '(vacío)');
  const callRes = await mcp.handleJsonRpc(
    JSON.stringify({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'set_volume', arguments: { level: 85 } },
    })
  );
  console.log('  tools/call set_volume(85) →', JSON.stringify(callRes.result));

  section('4. Máquina de estados (cola FIFO)');
  const sm = new DeviceStateMachine();
  for (const ev of ['WAKE_WORD_DETECTED', 'AUDIO_STREAM_STARTED', 'AUDIO_STREAM_FINISHED'] as const) {
    sm.enqueueEvent(ev);
  }
  const pathStates = await sm.processQueue();
  console.log('  transiciones:', pathStates.join(' → '));
  console.log('  estado final:', sm.getState());
  const lastLog = sm.getLogs().at(-1);
  if (lastLog) {
    console.log('  último log:', `[${lastLog.level}]`, lastLog.message);
  }

  section('Resumen');
  console.log('  heap ~', sm.getMemoryUsageMB().toFixed(2), 'MB');
  console.log('\nContrato completo: npm test · lint/typecheck: npm run lint && npm run typecheck');
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('\nDemo falló:', message);
  process.exitCode = 1;
});