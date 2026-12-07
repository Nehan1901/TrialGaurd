import type { NextConfig } from "next";

const config: NextConfig = {
  // Keep the project-owned AGENTS.md stable on local launches.
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  poweredByHeader: false,
};

export default config;
