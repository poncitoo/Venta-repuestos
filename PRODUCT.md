# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- (Inferred from repo copy and flows) Personas en Chile que necesitan un repuesto automotriz (dueños de vehículo) y buscan por nombre, código OEM o código interno para revisar precio y disponibilidad.
- (Inferred) Posibles mecánicos/talleres como audiencia secundaria: el sistema maneja un precio "público" y un precio "taller" y el panel se orienta a gestión de inventario.
- (Open) Confirmar quién es el cliente principal (solo B2C, B2C + talleres, o solo B2B) y en qué situación concreta usan el sitio.

## Product Purpose

- AutoParts es un catálogo web de repuestos automotrices. Permite explorar, buscar y filtrar repuestos, ver su detalle (código, calidad, stock, precio) y armar una selección en un carrito.
- Éxito (inferred): que un visitante encuentre el repuesto correcto y pueda consultar o concretar su compra con información clara de disponibilidad y precio.
- (Open) Confirmar si el objetivo de negocio es vender en operación, captar consultas para una tienda existente, o servir como demostración.

## Positioning

- (Inferred, a confirmar) Catálogo enfocado en encontrar la pieza correcta por código OEM/código interno con precios en CLP y stock visible, en español para el mercado chileno.

## Operating Context

- (Inferred) El visitante llega con una necesidad de repuesto (nombre de pieza o código OEM/interno) y usa búsqueda/filtros para ubicarlo; puede comparar calidad y disponibilidad.
- El catálogo se alimenta desde una base de datos Supabase (tabla `productos`) y el panel admin permite crear/editar/eliminar repuestos, gestionar vehículos y compatibilidad, e importar inventario desde planillas (CSV/XLSX).
- (Open) Contexto real de venta/atención (tienda física, atención por WhatsApp/teléfono, despacho, etc.) no está definido en el repo.

## Capabilities and Constraints

- Capacidades confirmadas en código:
  - Catálogo público (`index.html`): hero con buscador, accesos por categoría (filtro por nombre), listado con búsqueda por nombre/OEM/código interno, filtros por calidad y disponibilidad, ordenamiento, paginación, modal de detalle, carrito lateral con cantidades y total estimado.
  - Autenticación de usuarios con Supabase Auth (registro con nombre/apellido/email/contraseña, inicio/cierre de sesión). UI en español.
  - Panel de administración (`Admin.html`): CRUD de repuestos, gestión de vehículos, vínculo de compatibilidad producto↔vehículo, importación desde Excel/CSV (SheetJS) que actualiza/crea productos.
  - Datos en Supabase: tablas `productos`, `vehiculos`, `compatibilidad` (referenciadas en código).
- Restricciones/hechos confirmados:
  - El carrito se declara explícitamente como "demostración frontend" y el botón de compra indica que se requiere conectar checkout/canal de contacto para pedidos reales.
  - Precios manejados en CLP (pesos chilenos, sin decimales). Campos de precio: `precio_publico` y `precio_taller`.
  - Contenido/idioma: español, orientado a Chile.
  - Stack real del sitio público/admin: páginas HTML estáticas con Bootstrap 5 (CDN), JavaScript vanilla por módulos, Supabase JS; `Admin.html` usa SheetJS por CDN. Existe además un esqueleto Vite+React (`src/` con plantilla por defecto) y `conexion.js` en raíz; la relación entre ambos frentes no está aclarada en el repo.
  - Credenciales/URL de Supabase están embebidas en el código cliente (`conexion.js` y referencias de import).
- (Open) Flujo real de pedido/pago (contacto/WhatsApp, compra en tienda, checkout online futuro).
- (Open) Si `precio_taller` y la compatibilidad vehículo↔repuesto son reglas de negocio que deben exponerse al usuario final o solo uso interno.

## Brand Commitments

- Nombre de marca en uso: "AutoParts" (con símbolo de engranaje y punto en azul) en sitio y panel.
- Tono/voz observado (inferred): directo y funcional en español ("Encuentra la pieza que mueve tu camino.", "Tu vehículo merece el repuesto correcto.").
- Paleta/UI actual observada (no prescriptiva): tema oscuro con acento azul (`#38bdf8`), tipografía Inter.
- (Open) No hay logo/asset de marca propio en el repo más allá del wordmark tipográfico e íconos Bootstrap; confirmar si existen assets o lineamientos de marca.

## Evidence on Hand

- Código fuente: `index.html` (storefront), `Admin.html` (panel admin), `conexion.js` (cliente Supabase), `vite.config.js`, `src/` (plantilla Vite+React por defecto sin integrar al storefront).
- Assets en repo: `public/favicon.svg`, `public/icons.svg`, `src/assets/hero.png|react.svg|vite.svg`.
- No hay testimonios, casos, métricas, política de envío/devolución, datos de contacto real (teléfono/WhatsApp/dirección) ni catálogo de productos en el repo (los productos vienen de Supabase).
- (Open) Disponibilidad de fotos reales de productos, datos de contacto/ubicación del negocio y copy comercial definitivo.

## Product Principles

- (Inferred) Claridad de pieza: ayudar a identificar el repuesto correcto mediante nombre, código OEM/código interno y datos visibles (calidad, stock, precio).
- (Inferred) Transparencia de disponibilidad y precio: mostrar stock y precio en CLP de forma directa.
- (Inferred) Operación práctica: el catálogo debe reflejar el inventario real y soportar actualización ágil (incluida carga por planilla).
- (Open) Confirmar prioridades de negocio (confianza/calidad, precio, rapidez de atención, cobertura de catálogo, etc.).

## Accessibility & Inclusion

- (Open) No se estableció un estándar de accesibilidad ni necesidades específicas de usuarios. El código incluye algunos atributos `aria`/labels básicos; no hay requisito formal confirmado.
