# GoTracker (Local Run Instructions)

Este proyecto contiene `src/App.jsx` (componente principal). Para ejecutar localmente se recomienda usar Vite.

Pasos rápidos:

1. Instala dependencias:

```powershell
npm install
```

2. Arranca el servidor de desarrollo:

```powershell
npm run dev
```

Notas y validaciones importantes:
- `src/App.jsx` espera una configuración de Firebase. Reemplaza la constante `FALLBACK_FIREBASE_CONFIG.apiKey` con tu API Key real si quieres usar Firestore y Auth.
- El proyecto usa clases de Tailwind; sin configuración de Tailwind la app funcionará pero no tendrá las utilidades completas de Tailwind. Si quieres habilitar Tailwind, puedo añadir la configuración.
- Dependencias principales: `react`, `react-dom`, `firebase`, `lucide-react`, `date-fns`, `vite`.

Si quieres, puedo:
- Ejecutar `npm install` aquí y arrancar el servidor (dime si quieres que lo haga).
- Añadir configuración de Tailwind y PostCSS para obtener estilos exactos.
- Incluir ejemplo de `.env` para la clave de Firebase (recomendado).
