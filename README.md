# True-Reserve Web (Next.js)

```powershell
npm install
npm run dev      # http://localhost:3000
```

- **Modo demo (sin backend):** no definas `NEXT_PUBLIC_API_URL`; los datos quedan en localStorage.
- **Con la API Flask:** crea `.env.local` con `NEXT_PUBLIC_API_URL=http://localhost:5000` y reinicia `npm run dev`.

Usuarios demo: `admin@truereserve.cl / admin123`, `trabajador@truereserve.cl / trabajo123` (botones de acceso rápido en el login).

Archivos: `lib/api.ts` (capa de datos API/mock) y `app/page.tsx` (login, tablero verde/rojo, check-in/out, ficha, espacios y trabajadores).
