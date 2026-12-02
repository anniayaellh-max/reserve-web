# True-Reserve Web (Next.js)

```powershell
npm install
npm run dev      # http://localhost:3000
```

- **Modo demo (sin backend):** no definas `NEXT_PUBLIC_API_URL`; los datos quedan en localStorage.
- **Con la API Flask:** crea `.env.local` con `NEXT_PUBLIC_API_URL=http://localhost:5000` y reinicia `npm run dev`.

En modo demo no hay usuarios precargados: crea una cuenta con **Regístrate**. Con la API, las cuentas demo se configuran en el `.env` de la API.

Archivos: `lib/api.ts` (capa de datos API/mock) y `app/page.tsx` (login, tablero verde/rojo, check-in/out, ficha, espacios y trabajadores).

## Despliegue en Vercel

Proyecto de Vercel con este repositorio (Vercel detecta Next.js solo).

Variables de entorno:
- `NEXT_PUBLIC_API_URL` = `/` (la API se usa a través de esta misma web)
- `BACKEND_URL` = la URL del proyecto de la API en Vercel (ej. `https://reserve-api-xxxx.vercel.app`)

La web reenvía `/api/*` a la API, así el navegador solo habla con un sitio.
