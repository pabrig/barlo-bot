import { test } from 'node:test';
import assert from 'node:assert';
import { ProtocolClient, McpServer } from '../src/index.js';

test('C6: timeout de conexion y reintento exponencial con fallback a Standby', async () => {
  const protocol = new ProtocolClient();

  // Simular reintentos exitosos con retroceso
  const connected = await protocol.connect('wss://api.xiaozhi.me/v1', {
    maxRetries: 2,
    simulateFailures: 1
  });
  assert.strictEqual(connected, true);
  assert.strictEqual(protocol.getState(), 'Connected');

  // Simular fallo tras superar reintentos máximos
  await assert.rejects(async () => {
    await protocol.connect('wss://invalid.host/ws', {
      maxRetries: 2,
      simulateFailures: 5
    });
  }, /timed out after 2 retries/);

  assert.strictEqual(protocol.getState(), 'Standby');
});

test('C9: descarte idempotente de tramas duplicadas', () => {
  const protocol = new ProtocolClient();

  const msgId = 'msg-uuid-12345';
  assert.strictEqual(protocol.isDuplicate(msgId), false, 'La primera vez no debe ser duplicado');
  assert.strictEqual(protocol.isDuplicate(msgId), true, 'La segunda vez debe ser detectado como duplicado');
  assert.strictEqual(protocol.isDuplicate('msg-uuid-67890'), false, 'Nuevo ID no es duplicado');
});

test('C10: transicion graceful a Standby ante desconexion', async () => {
  const protocol = new ProtocolClient();

  await protocol.connect('wss://api.xiaozhi.me/v1');
  assert.strictEqual(protocol.getState(), 'Connected');

  // Simular desconexión abrupta
  protocol.onDisconnect();
  assert.strictEqual(protocol.getState(), 'Standby', 'Debe regresar al estado Standby de forma segura');
});

test('MCP Tools JSON-RPC interoperability test', async () => {
  const mcp = new McpServer();
  mcp.registerTool('set_volume', 'Ajusta el volumen', { level: 'number' }, (args) => {
    return { status: 'ok', volume: args.level };
  });

  const listRes = await mcp.handleJsonRpc(JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/list'
  }));
  assert.ok(listRes.result);

  const callRes = await mcp.handleJsonRpc(JSON.stringify({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: {
      name: 'set_volume',
      arguments: { level: 90 }
    }
  }));
  assert.ok(callRes.result);
});
