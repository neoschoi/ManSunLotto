/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: process.env.BUILD_TARGET === 'mobile' ? 'export' : undefined,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
