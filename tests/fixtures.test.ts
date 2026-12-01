import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { AudioMock, ProtocolClient, McpServer } from '../src/index.js';

test('C3: rechaza entradas que superan limites de tamano (audio 32KB y JSON 64KB)', async () => {
  const audio = new AudioMock();
  const protocol = new ProtocolClient();
  const mcp = new McpServer();

  // 1. Fixture de audio válido (1024 bytes)
  const validAudio = fs.readFileSync('fixtures/audio/sample_16k_mono.raw');
  assert.doesNotThrow(() => {
    audio.writeChunk(validAudio);
  });
  assert.strictEqual(audio.getQueueLength(), 1);

  // 2. Fixture de audio que excede 32KB
  const oversizedAudio = fs.readFileSync('fixtures/audio/oversized_chunk.bin');
  assert.throws(() => {
    audio.writeChunk(oversizedAudio);
  }, /exceeds maximum allowed limit/);

  // 3. Fixture JSON válido
  const validJson = fs.readFileSync('fixtures/protocol/hello_valid.json', 'utf-8');
  const parsed = protocol.parseMessage(validJson);
  assert.strictEqual(parsed.type, 'hello');

  // 4. Fixture JSON que excede 64KB
  const oversizedJson = fs.readFileSync('fixtures/protocol/oversized_payload.json');
  assert.throws(() => {
    protocol.parseMessage(oversizedJson);
  }, /exceeds maximum limit/);

  // 5. MCP request que excede 64KB
  const mcpRes = await mcp.handleJsonRpc(oversizedJson);
  assert.ok(mcpRes.error);
  assert.strictEqual(mcpRes.error.code, -32600);
});

test('C7: rechaza payload con encoding invalido o corrompido', () => {
  const protocol = new ProtocolClient();

  const corruptedBytes = fs.readFileSync('fixtures/protocol/corrupted_encoding.bin');
  assert.throws(() => {
    protocol.parseMessage(corruptedBytes);
  }, /Invalid UTF-8 encoding detected/);

  assert.throws(() => {
    protocol.parseMessage('{ "type": "broken", invalid }');
  }, /Corrupted JSON structure/);
});
