import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["lvh.me", "*.lvh.me"],
  serverExternalPackages: [
    "@grpc/grpc-js",
    "@temporalio/client",
    "@temporalio/common",
    "@temporalio/proto",
    "@napi-rs/canvas",
  ],
};

export default nextConfig;
