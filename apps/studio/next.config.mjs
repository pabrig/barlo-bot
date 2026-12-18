import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

const basePath = (globalThis.process?.env?.BARLO_STUDIO_BASE_PATH ?? '').trim() || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath,
  env: {
    NEXT_PUBLIC_STUDIO_BASE_PATH: basePath,
  },
  distDir: 'dist',
  outputFileTracingRoot: path.resolve(dir, '../..'),
  reactStrictMode: true,
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@barlo/core': path.resolve(dir, '../../src'),
    };
    return config;
  },
};

export default nextConfig;