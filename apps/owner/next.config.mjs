/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@piscineiro/shared'],
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
};

export default nextConfig;
