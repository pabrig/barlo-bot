import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBarloPresetFile } from './barlo-preset-validate-lib.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const targetArg = process.argv[2] ?? path.join(root, 'fixtures', 'barlo-preset-v1-minimal.json');
const targetPath = path.isAbsolute(targetArg) ? targetArg : path.join(root, targetArg);

const result = validateBarloPresetFile(targetPath);
if (!result.ok) {
  console.error(`❌ Preset inválido (${result.reason}): ${path.relative(root, targetPath)}`);
  process.exit(1);
}

console.log(`✅ Preset válido: ${path.relative(root, targetPath)}`);