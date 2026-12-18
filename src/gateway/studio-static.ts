import fs from 'node:fs/promises';
import path from 'node:path';

const MIME_BY_EXT: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

export const DEFAULT_STUDIO_MOUNT_PATH = '/studio';

export function normalizeStudioMountPath(mount: string | undefined): string {
  const trimmed = (mount ?? DEFAULT_STUDIO_MOUNT_PATH).trim() || DEFAULT_STUDIO_MOUNT_PATH;
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const withoutTrailing = withLeading.replace(/\/+$/, '');
  return withoutTrailing || DEFAULT_STUDIO_MOUNT_PATH;
}

export function studioRelativePath(pathname: string, mountPath: string): string | null {
  const mount = normalizeStudioMountPath(mountPath);
  if (pathname === mount) {
    return '';
  }
  const prefix = `${mount}/`;
  if (!pathname.startsWith(prefix)) {
    return null;
  }
  return pathname.slice(prefix.length);
}

export function resolveStudioStaticRoot(envValue: string | undefined, cwd = process.cwd()): string {
  const raw = envValue?.trim();
  if (raw) {
    return path.resolve(cwd, raw);
  }
  return path.resolve(cwd, 'apps/studio/dist');
}

function contentTypeFor(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_BY_EXT[ext] ?? 'application/octet-stream';
}

function resolveWithinRoot(rootDir: string, relativePath: string): string | null {
  const root = path.resolve(rootDir);
  const target = path.resolve(root, relativePath || 'index.html');
  const rootWithSep = root.endsWith(path.sep) ? root : `${root}${path.sep}`;
  if (target !== root && !target.startsWith(rootWithSep)) {
    return null;
  }
  return target;
}

export async function readStudioStaticFile(
  rootDir: string,
  relativePath: string
): Promise<{ absolutePath: string; body: Buffer; contentType: string } | null> {
  const rel = relativePath || 'index.html';
  let candidate = resolveWithinRoot(rootDir, rel);
  if (!candidate) {
    return null;
  }

  try {
    let stat = await fs.stat(candidate);
    if (stat.isDirectory()) {
      candidate = path.join(candidate, 'index.html');
      stat = await fs.stat(candidate);
    }
    if (!stat.isFile()) {
      return null;
    }
    const body = await fs.readFile(candidate);
    return { absolutePath: candidate, body, contentType: contentTypeFor(candidate) };
  } catch {
    const htmlFallback = resolveWithinRoot(rootDir, `${rel}.html`);
    if (htmlFallback) {
      try {
        const stat = await fs.stat(htmlFallback);
        if (stat.isFile()) {
          const body = await fs.readFile(htmlFallback);
          return {
            absolutePath: htmlFallback,
            body,
            contentType: contentTypeFor(htmlFallback),
          };
        }
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function studioStaticDirReady(rootDir: string): Promise<boolean> {
  try {
    const indexPath = path.join(path.resolve(rootDir), 'index.html');
    const stat = await fs.stat(indexPath);
    return stat.isFile();
  } catch {
    return false;
  }
}