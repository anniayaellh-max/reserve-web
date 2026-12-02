import { NextRequest, NextResponse } from "next/server";

// CSP estricta con nonce (sin 'unsafe-inline' ni 'unsafe-eval' en producción).
// En cada petición se genera un nonce aleatorio; Next.js lo lee de la cabecera CSP
// y lo agrega a sus propios <script> y <style>. Cualquier script inyectado sin ese
// nonce es bloqueado por el navegador (protección contra XSS).
const isDev = process.env.NODE_ENV === "development";

// La app llama a la API Flask desde el navegador: su origen debe estar permitido.
function origenApi(): string {
  // Con "/" (API detrás de esta misma web) basta 'self'; solo se agregan orígenes http(s).
  try {
    const url = new URL(process.env.NEXT_PUBLIC_API_URL ?? "");
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : "";
  } catch {
    return "";
  }
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const api = origenApi();

  const csp = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""};
    style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`};
    img-src 'self' blob: data:;
    font-src 'self';
    connect-src 'self'${api ? ` ${api}` : ""}${isDev ? " ws: wss:" : ""};
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
  `
    .replace(/\s{2,}/g, " ")
    .trim();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Todas las rutas excepto archivos estáticos (reciben su CSP desde next.config.ts)
  // y /api (se reenvía a la API Flask, que pone sus propias cabeceras).
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};
