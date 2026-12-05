import type { NextConfig } from "next";

// `next dev` refuses its scripts to any host but localhost, so a phone that opens the site
// at APP_URL would get a form that never becomes active. Has no effect on a production build.
const appUrl = process.env.APP_URL ?? "http://192.168.1.64";

// Every page depends on the signed-in user, so Cache Components stays off: with it,
// a denied page would answer 200 instead of a real redirect or 404.
const nextConfig: NextConfig = {
  allowedDevOrigins: URL.canParse(appUrl) ? [new URL(appUrl).hostname] : [],
};

export default nextConfig;
