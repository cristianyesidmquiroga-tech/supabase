# Reglas del repositorio

Catálogo público y panel administrativo con roles para una tienda de ropa femenina. React 19, TypeScript, Tailwind CSS 4 y Supabase (PostgreSQL con Row Level Security, Auth y Storage), servido con Nginx en Docker y desplegado en Coolify.

## Comandos

- Instalar: `npm ci --legacy-peer-deps` (Node 24, igual que la imagen de Docker).
- Probar todo: `npm run lint && npm run test` (obligatorio antes de cada commit). `lint` revisa tipos con `tsc --noEmit` y `test` corre Vitest.
- Compilar: `npm run build` (deja `dist/`).
- Correr en local: `npx vite --port 3000 --host 127.0.0.1`. Necesita `.env` con las dos variables de Supabase.
- Entregar: `node ~/repos/herramientas/skills/git/entregar.js "tipo: descripción" --probar "npm run lint && npm run test"`.

## Reglas

- Todo en español: commits, PR, issues y textos de la interfaz.
- Una funcionalidad por rama y por PR, con su issue; commits `tipo: descripción`.
- Nada de force, reset --hard, amend ni rebase sobre lo publicado; se corrige con `git revert`.
- Sin atribución a herramientas de IA en commits, PRs ni archivos. `CLAUDE.md` y `.claude/` nunca se suben.
- Archivos de código de máximo 700 líneas y casi sin comentarios.
- Todo lo nuevo entra con sus pruebas en `src/test/`; una tarea solo se cierra con las pruebas en verde y su salida pegada en el PR.
- El `.env` real no se sube; cada variable nueva va documentada en `.env.example`.
- Dependencias nuevas o actualizadas solo con aprobación.
- Los datos de contacto que dejan las clientas se tratan según la Ley 1581 de 2012: solo lo necesario para responder.

## Reglas de Supabase

- RLS activo en toda tabla, vista expuesta y bucket. Una tabla nueva no entra sin sus políticas.
- En el cliente solo van `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. Nunca la `service_role`, ni en el código ni en variables `VITE_`.
- Vite incrusta las variables al compilar: en Coolify van como Build Variables.
- Los permisos por rol (administradora, supervisor, empleada) se deciden en `src/lib/permisos.ts` y se repiten en las políticas RLS. Cambiar uno sin el otro es un error; el panel solo oculta, la base es la que bloquea.
- El supervisor crea y edita pero nunca elimina ni gestiona usuarios.
- El registro público de Supabase Auth queda apagado; las cuentas las crea la administradora.

## Reglas de la tienda

- Nada de datos inventados que la clienta lea como hechos (contadores, reseñas, escasez): "más vendidos" sale de la vista real `productos_mas_vendidos` (Ley 1480 de 2011).
- Un producto sin precio muestra "Consultar precio", nunca un valor de relleno.
- Colores, tipografía y espaciado salen de `src/styles/tokens.css`.

## Estructura

- `src/main.tsx` y `src/App.tsx`: montaje y rutas (sitio público en `/` y `/politicas/:slug`, panel en `/equipo/...`).
- `src/components/publico/`: secciones de la landing (portada, colección, más vendidos, detalle en modal, nosotros, contacto, ubicación, WhatsApp).
- `src/components/panel/`: layout del panel, `RutaProtegida`, aviso de sin permiso y `producto/` (tallas, fotos y visibilidad del formulario de prenda).
- `src/components/ui/`: botones, campos, modales, confirmación, toasts, paginación y skeletons.
- `src/context/AuthContext.tsx`: sesión de Supabase y rol de la persona.
- `src/hooks/`: `useProductos`, `useConfig`, `useRol` y `useScrollReveal`.
- `src/lib/`: cliente de Supabase (`supabaseClient.ts`), permisos por rol (`permisos.ts`) y formato de precios y formularios (`format.ts`).
- `src/pages/`: landing y políticas; `panel/` tiene una página por sección (productos, categorías, promociones, sitio, políticas, mensajes, usuarios).
- `src/styles/tokens.css`: tokens de diseño.
- `src/test/`: pruebas de Vitest.
- `src/types/index.ts`: tipos de tablas, roles y acciones de permiso.
- `public/`: `robots.txt` y `llms.txt`.
- `docker/`: `Dockerfile` (compila con Node y sirve con Nginx) con su `Dockerfile.dockerignore`, `docker-compose.yml` con límites de memoria y CPU, y `nginx.conf` con la SPA y las cabeceras de seguridad.
