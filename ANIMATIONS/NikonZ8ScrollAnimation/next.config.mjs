/** @type {import('next').NextConfig} */
const nextConfig = {
  // Staticki eksport: `npm run build` pravi cist HTML/JS u folderu `out/`.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
