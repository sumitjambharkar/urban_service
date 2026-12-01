/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async redirects() {
    // old editor URLs now live in the admin panel
    return [
      { source: "/blog-upload", destination: "/admin/content/posts/new", permanent: false },
      { source: "/blog-upload/:slug", destination: "/admin/content/posts", permanent: false },
      { source: "/service-upload", destination: "/admin/content/services/new", permanent: false },
      { source: "/service-upload/:slug", destination: "/admin/content/services", permanent: false },
    ];
  },
};

module.exports = nextConfig;
