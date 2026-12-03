/** @type {import('next').NextConfig} */
const nextConfig = {
  // Standalone output for the Docker image (see Dockerfile).
  output: process.env.DOCKER_BUILD === "1" ? "standalone" : undefined,
  experimental: {
    // Node-only libraries: load them at runtime instead of bundling.
    serverComponentsExternalPackages: ["@react-pdf/renderer", "unpdf", "mammoth"],
  },
};

export default nextConfig;
