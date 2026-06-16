import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Transpile the shared workspace package (ships as TS source).
  transpilePackages: ['@artjournal/shared'],
};

export default nextConfig;
