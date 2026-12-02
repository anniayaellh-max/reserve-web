import type { NextConfig } from "next";

// Cabeceras de seguridad (hallazgos de OWASP ZAP: CSP, anti-clickjacking, etc.).
// La CSP de las páginas se genera en proxy.ts (con un nonce distinto por petición).
// Aquí van las cabeceras comunes a todas las respuestas.
const securityHeaders = [
  // Anti-clickjacking para navegadores antiguos que no entienden frame-ancestors.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

// Archivos estáticos (JS, CSS, imágenes, fuentes): no los cubre proxy.ts,
// así que reciben una CSP mínima que no permite nada extra ni ser embebidos.
const cspEstaticos = "default-src 'none'; frame-ancestors 'none'";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // cacheComponents / partialPrefetching se desactivan: la CSP con nonce exige
  // que las páginas se generen en cada petición (no son compatibles con el
  // prerenderizado parcial, según la guía de CSP de Next.js).
  poweredByHeader: false,
  // En producción (Render) el navegador solo habla con este sitio: /api/* se reenvía a la
  // API Flask (BACKEND_URL). Así la cookie de sesión es del mismo sitio y no hace falta CORS.
  async rewrites() {
    const backend = process.env.BACKEND_URL;
    return backend
      ? [{ source: "/api/:path*", destination: `${backend.replace(/\/$/, "")}/api/:path*` }]
      : [];
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        source: "/_next/static/(.*)",
        headers: [{ key: "Content-Security-Policy", value: cspEstaticos }],
      },
      {
        source: "/_next/image(.*)",
        headers: [{ key: "Content-Security-Policy", value: cspEstaticos }],
      },
      {
        source: "/favicon.ico",
        headers: [{ key: "Content-Security-Policy", value: cspEstaticos }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
