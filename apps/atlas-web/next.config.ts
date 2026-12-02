import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Workspace packages export TypeScript source; Next compiles them.
  transpilePackages: ['@atlas/analysis-contracts', '@atlas/demo-fixtures'],
};

export default nextConfig;
