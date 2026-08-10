/** @type {import('next').NextConfig} */
const nextConfig = {
  // Bypasses ESLint checks during production builds
  eslint: {
    ignoreDuringBuilds: true,
  },
  
  // Bypasses TS errors during packaging (since we run tsc --noEmit independently)
  typescript: {
    ignoreBuildErrors: true,
  },

  // Next.js 14 experimental setting to opt-out server-side packages from Webpack bundling
  experimental: {
    serverComponentsExternalPackages: ["@xenova/transformers", "onnxruntime-node"],
  },
  
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Treat native binary nodes as external imports
      config.externals = [...(config.externals || []), "onnxruntime-node", "@xenova/transformers"];
    }
    return config;
  },
};

export default nextConfig;
