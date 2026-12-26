import type { NextConfig } from 'next';

const config: NextConfig = {
  // The landing page has no server needs, so it exports to plain files in /out.
  // Remove this line when the page moves into the main 4Decades app.
  output: 'export',
  images: { unoptimized: true },
  devIndicators: false,
  agentRules: false,
};

export default config;
