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
    // Keep URL-versioned profile images in Next's image cache for a day.
    minimumCacheTTL: 60 * 60 * 24,
  },
};

export default nextConfig;
