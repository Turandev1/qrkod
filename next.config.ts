import type { NextConfig } from "next";

// Every page depends on the signed-in user, so Cache Components stays off: with it,
// a denied page would answer 200 instead of a real redirect or 404.
const nextConfig: NextConfig = {};

export default nextConfig;
