/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        port: "",
        pathname: "/*/image/upload/**",
        search: "",
      },
    ],
    formats: ["image/avif", "image/webp"],
    // Keep the optimized-image cache useful without retaining member photos for too long.
    minimumCacheTTL: 60 * 60 * 4,
  },
};

export default nextConfig;
