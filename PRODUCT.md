# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (mixed):** Dueños de vehículos en Chile que buscan un repuesto específico y necesitan confirmar compatibilidad (por nombre o código OEM/interno), disponibilidad y precio rápido.
- **Primary (mixed):** Talleres y mecánicos que compran repuestos de forma recurrente para trabajos del día a día, con foco en búsqueda por código OEM/código interno, stock y precio.

## Product Purpose

AutoParts es un catálogo web de repuestos y accesorios automotrices que permite buscar y revisar repuestos (nombre, códigos OEM/interno, marca, calidad, stock, precio en CLP) para decidir y concretar una compra.

- **Objetivo actual (confirmado por el responsable):** habilitar venta online con checkout directamente en el sitio.
- **Estado actual observado en el repo:** el sitio funciona como catálogo con carrito en el front; no hay flujo de pago/checkout implementado (el carrito indica que falta conectar checkout o un canal de contacto). La brecha entre objetivo y estado actual es una decisión/implementación pendiente.

## Positioning

- Catálogo orientado a búsqueda práctica por nombre o código (OEM/código interno), útil tanto para particulares como para talleres.
- Precios mostrados en pesos chilenos (CLP) y contenido en español.
- **Abierto:** propuesta diferenciadora frente a otros vendedores de repuestos (p. ej., cobertura, rapidez, garantía, asesoría) no definida aún.

## Operating Context

- Los usuarios llegan con una necesidad concreta (repuesto por nombre o por código) y quieren resolver si está disponible y a qué precio.
- Talleres/mecánicos probablemente consultan desde contexto de trabajo (rápido, repetitivo, orientado a código). Dueños de vehículo consultan de forma ocasional y necesitan claridad sobre el repuesto.
- **Abierto:** zona/área de servicio, despacho o retiro, y horarios no definidos.

## Capabilities and Constraints

- **Capacidades observadas (repo):**
  - Storefront web (`index.html`, Bootstrap + JS) con: portada/buscador, categorías/atajos por nombre, catálogo con filtros (búsqueda, calidad, stock, orden), paginación, ficha de producto (modal), carrito (offcanvas) y autenticación de usuario (registro/login) vía Supabase.
  - Datos de producto leídos desde Supabase (`productos`: nombre, codigo_oem, codigo_interno, marca, calidad, stock, precio_publico, imagen_url, descripcion).
  - Panel de administración (`Admin.html`) presente en el repo.
  - Existe también un scaffold Vite + React (`src/`, paquete `venta-repuestos`) con la plantilla por defecto de Vite sin integrar al storefront actual.
- **Restricciones/decisiones abiertas:**
  - Checkout/pago online: objetivo confirmado, implementación pendiente (no hay proveedor/flujo definido).
  - No hay hechos de negocio fijados (ubicación, despacho/retiro, políticas, horarios, datos de contacto reales para venta).
  - Moneda/contenido actual: CLP y español (observado en UI).
  - No inventar testimonios, precios/promociones, garantías, tiempos de despacho ni claims de cobertura.

## Brand Commitments

- Nombre visible en el producto: **AutoParts** (observado en UI/títulos).
- Idioma: español (Chile). Moneda mostrada: CLP.
- **Abierto:** voz de marca, identidad visual formal, logo definitivo y otros compromisos de marca no definidos.

## Evidence on Hand

- Código del storefront: `index.html` (catálogo/carrito/auth) y `conexion.js` (cliente Supabase).
- Panel: `Admin.html`.
- Scaffold: `src/App.jsx`, `src/App.css`, `src/index.css` (plantilla Vite por defecto, no integrada).
- Configuración: `package.json` (Vite + React + `@supabase/supabase-js`).
- Activos: `src/assets/` (hero/react/vite) y `public/` (favicon/icons).
- **Ausencias a no fabricar:** no hay testimonios, casos, políticas de envío/devolución, datos de contacto comercial verificados, ni métricas/claims de negocio.

## Product Principles

- **Encontrabilidad primero:** permitir llegar al repuesto correcto rápido por nombre o código OEM/interno.
- **Confianza por claridad:** mostrar datos concretos (código, marca, calidad, stock, precio CLP) sin promesas no confirmadas.
- **Sirve a dos ritmos:** útil para el comprador ocasional (B2C) y eficiente para el taller/mecánico recurrente.
- **Compra real como norte:** las decisiones de producto deben acercar el sitio a una venta online completada (checkout), no solo a la vitrina.
- **Hechos antes que relleno:** no inventar información comercial, logística ni de marca; marcar lo abierto.
