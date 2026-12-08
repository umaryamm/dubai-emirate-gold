/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=(self)",
          },
        ],
      },
    ];
  },
  // Temporary until these pages are built
  async redirects() {
    return [
      {
        source: "/invest",
        destination: "/sign-up?type=INVESTOR",
        permanent: false,
      },
      {
        source: "/become-a-worker",
        destination: "/sign-up?type=WORKER",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
