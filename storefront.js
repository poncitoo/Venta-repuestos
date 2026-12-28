import { supabase } from './conexion.js'
import { VEHICULOS_DEMO } from './vehiculos-demo.js'
import { generarComprobantePdf, nombreArchivoComprobante } from './comprobante-pdf.js'


document.documentElement.classList.add('js')


const $ = (id) => document.getElementById(id)


const IMAGEN_FALLBACK = "data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'500'%20height%3D'350'%20viewBox%3D'0%200%20500%20350'%3E%3Crect%20width%3D'500'%20height%3D'350'%20fill%3D'%23f1f5f9'%2F%3E%3Cg%20fill%3D'none'%20stroke%3D'%2394a3b8'%20stroke-width%3D'10'%20stroke-linecap%3D'round'%20stroke-linejoin%3D'round'%20opacity%3D'.55'%3E%3Ccircle%20cx%3D'250'%20cy%3D'158'%20r%3D'54'%2F%3E%3Cpath%20d%3D'M250%2082v26M250%20208v26M174%20158h26M300%20158h26M196%20104l18%2018M304%20212l-18-18M304%20104l-18%2018M196%20212l18-18'%2F%3E%3C%2Fg%3E%3Ctext%20x%3D'250'%20y%3D'288'%20font-family%3D'Segoe%20UI%2CArial%2Csans-serif'%20font-size%3D'22'%20fill%3D'%2394a3b8'%20text-anchor%3D'middle'%20letter-spacing%3D'3'%3EREPUESTO%3C%2Ftext%3E%3C%2Fsvg%3E"
const CLAVE_TEMA = 'autoparts-theme'
const CLAVE_CARRITO = 'autoparts-cart'

// Datos del local y costos de entrega. Ajusta estos valores si cambian las
// condiciones comerciales de AutoParts.
const TIENDA = {
  nombre: 'AutoParts',
  // Dirección de demostración: reemplázala por la dirección real del local.
  direccion: 'Av. Principal 1234, Santiago Centro, Santiago',
}

const COSTO_ENVIO_DOMICILIO = 3990

const METODOS_ENTREGA = {
  despacho: {
    etiqueta: 'Envío a domicilio',
    etiquetaCorta: 'Envío a domicilio',
    etiquetaDireccion: 'Dirección de entrega',
    icono: 'bi-truck',
  },
  retiro: {
    etiqueta: 'Retiro presencial en tienda',
    etiquetaCorta: 'Retiro en tienda',
    etiquetaDireccion: 'Dirección del local',
    icono: 'bi-shop',
  },
}

const dinero = (valor) => Number(valor || 0).toLocaleString('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

function escapar(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (caracter) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[caracter])
}

function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function imagenSegura(url) {
  const limpia = String(url ?? '').trim()
  if (!limpia) return IMAGEN_FALLBACK
  if (limpia.startsWith('./') || limpia.startsWith('/')) return limpia

  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,[a-zA-Z0-9+/=\s]+$/.test(limpia)) {
    return limpia.replace(/\s+/g, '')
  }

  try {
    const parsed = new URL(limpia)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href
  } catch {
    // La URL no es válida: se usa la imagen de respaldo.
  }

  return IMAGEN_FALLBACK
}

function atributoImagen(url, alt) {
  return `src="${escapar(imagenSegura(url))}" alt="${escapar(alt || 'Repuesto')}" loading="lazy" decoding="async"`
}

// Si una foto externa falla (bloqueo, 404 o URL rota) se sustituye por el
// respaldo local una sola vez. El evento "error" no burbujea: se captura.
function iniciarRespaldoImagenes() {
  document.addEventListener('error', (evento) => {
    const imagen = evento.target
    if (!(imagen instanceof HTMLImageElement) || imagen.dataset.respaldo) return
    imagen.dataset.respaldo = '1'
    imagen.src = IMAGEN_FALLBACK
  }, true)
}

function codigoAlternativo(producto) {
  return producto?.codigo_alternativo
    || producto?.codigo_alt
    || producto?.codigo_equivalente
    || producto?.codigo_alterno
    || ''
}

const CATEGORIAS = [
  { id: 'motor', nombre: 'Motor', icono: 'bi-gear-wide-connected', claves: ['motor', 'bujia', 'piston', 'culata', 'ciguenal', 'valvula', 'turbina', 'radiador', 'inyector'] },
  { id: 'frenos', nombre: 'Frenos', icono: 'bi-disc', claves: ['freno', 'pastilla', 'disco', 'caliper', 'mordaza'] },
  { id: 'suspension', nombre: 'Suspensión', icono: 'bi-arrows-vertical', claves: ['suspension', 'amortiguador', 'resorte', 'rotula', 'buje', 'terminal', 'barra estabilizadora'] },
  { id: 'transmision', nombre: 'Transmisión', icono: 'bi-arrow-repeat', claves: ['transmision', 'caja de cambio', 'embrague', 'clutch', 'cardan', 'diferencial'] },
  { id: 'filtros', nombre: 'Filtros', icono: 'bi-funnel', claves: ['filtro'] },
  { id: 'iluminacion', nombre: 'Iluminación', icono: 'bi-lightbulb', claves: ['luz', 'faro', 'lampara', 'bombilla', 'foco', 'intermitente', 'neblinero'] },
  { id: 'electrico', nombre: 'Eléctrico', icono: 'bi-lightning-charge', claves: ['electrico', 'bateria', 'alternador', 'bobina', 'sensor', 'fusible', 'arranque'] },
  { id: 'carroceria', nombre: 'Carrocería', icono: 'bi-car-front', claves: ['ventana', 'parabrisas', 'espejo', 'capot', 'guardafango', 'parachoques', 'puerta', 'techo', 'maletero', 'carroceria'] },
  { id: 'accesorios', nombre: 'Accesorios', icono: 'bi-stars', claves: ['accesorio', 'decoracion', 'tapiz', 'alfombra', 'organizador', 'perfume'] },
  { id: 'otros', nombre: 'Otros', icono: 'bi-three-dots', claves: [] },
]

const CATEGORIAS_VISIBLES = CATEGORIAS.filter((categoria) => categoria.id !== 'otros')
const CATEGORIAS_POR_ID = new Map(CATEGORIAS.map((categoria) => [categoria.id, categoria]))

function clasificarProducto(producto) {
  // Los códigos internos suelen describir la categoría (ej. "motor1"); se
  // incluyen para no depender de nombres comerciales ambiguos
  const texto = normalizar([
    producto?.nombre,
    producto?.descripcion,
    producto?.categoria,
    producto?.tipo,
    producto?.codigo_interno,
    producto?.codigo_oem,
    codigoAlternativo(producto),
  ].filter(Boolean).join(' '))

  const encontradas = CATEGORIAS
    .filter((categoria) => categoria.claves.some((clave) => texto.includes(normalizar(clave))))
    .map((categoria) => categoria.id)

  return encontradas.length ? [...new Set(encontradas)] : ['otros']
}

function textoProducto(producto) {
  return normalizar([
    producto?.nombre,
    producto?.codigo_oem,
    producto?.codigo_interno,
    codigoAlternativo(producto),
    producto?.marca,
    producto?.descripcion,
  ].filter(Boolean).join(' '))
}

function luhnValido(numero) {
  const digitos = String(numero || '').replace(/\D/g, '')
  if (digitos.length < 13 || digitos.length > 19) return false

  let suma = 0
  let doble = false
  for (let i = digitos.length - 1; i >= 0; i--) {
    let digito = Number(digitos[i])
    if (doble) {
      digito *= 2
      if (digito > 9) digito -= 9
    }
    suma += digito
    doble = !doble
  }
  return suma % 10 === 0
}

function MarcaTarjeta(numero) {
  const digitos = String(numero || '').replace(/\D/g, '')
  if (/^4/.test(digitos)) return { nombre: 'Visa', icono: 'bi-credit-card-2-front-fill' }
  if (/^(5[1-5]|2[2-7])/.test(digitos)) return { nombre: 'Mastercard', icono: 'bi-credit-card-fill' }
  if (/^3[47]/.test(digitos)) return { nombre: 'American Express', icono: 'bi-credit-card' }
  return { nombre: 'Tarjeta', icono: 'bi-credit-card' }
}

function leerCarrito() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || '[]')
    if (!Array.isArray(datos)) return []
    return datos
      .map(normalizarItemCarrito)
      .filter(Boolean)
  } catch {
    return []
  }
}

function normalizarItemCarrito(item) {
  if (!item || item.id === undefined || item.id === null) return null
  return {
    id: item.id,
    nombre: String(item.nombre || 'Repuesto'),
    codigo_oem: item.codigo_oem || '',
    codigo_interno: item.codigo_interno || '',
    codigo_alternativo: codigoAlternativo(item),
    precio_publico: Number(item.precio_publico) || 0,
    stock: Number(item.stock) || 0,
    imagen_url: item.imagen_url || '',
    calidad: item.calidad || '',
    cantidad: Math.max(1, Math.floor(Number(item.cantidad) || 1)),
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(estado.carrito))
  } catch {
    // Sin almacenamiento disponible: el carrito sigue funcionando en memoria.
  }
}

const estado = {
  productos: [],
  productosFiltrados: [],
  carrito: leerCarrito(),
  paginaActual: 1,
  productosPorPagina: 9,
  filtroCategoria: '',
  modoBusqueda: 'vehiculo',
  vehiculos: [],
  compatibilidadReal: null,
  vehiculosDemo: true,
  categoriaCatalogo: '',
  busquedaCatalogo: '',
  usuarioActual: null,
  pedido: null,
  comprobantePdf: null,
  productosCargados: false,
}



const prefiereMenosMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

let temporizadorTema = null

function actualizarBotonTema() {
  const boton = $('themeToggle')
  if (!boton) return
  const tema = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
  const etiqueta = tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  boton.setAttribute('aria-label', etiqueta)
  boton.setAttribute('title', etiqueta)
  boton.setAttribute('aria-pressed', String(tema === 'light'))
  boton.dataset.tema = tema
}

function aplicarTema(tema, animar = true) {
  const root = document.documentElement
  const normalizado = tema === 'light' ? 'light' : 'dark'

  if (animar && !prefiereMenosMovimiento()) {
    root.classList.add('theme-transition')
    clearTimeout(temporizadorTema)
    temporizadorTema = window.setTimeout(() => root.classList.remove('theme-transition'), 420)
  }

  root.dataset.theme = normalizado
  root.dataset.bsTheme = normalizado

  try {
    localStorage.setItem(CLAVE_TEMA, normalizado)
  } catch {
    // Sin almacenamiento disponible: el tema se mantiene durante la sesión.
  }

  const meta = $('metaThemeColor')
  if (meta) meta.setAttribute('content', normalizado === 'light' ? '#f5f8fc' : '#0b1220')

  actualizarBotonTema()
}

function alternarTema() {
  const tema = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
  aplicarTema(tema)
}

function iniciarTema() {
  actualizarBotonTema()

  $('themeToggle')?.addEventListener('click', alternarTema)

  window.addEventListener('storage', (evento) => {
    if (evento.key !== CLAVE_TEMA) return
    aplicarTema(evento.newValue === 'light' ? 'light' : 'dark', false)
  })
}

const ICONOS_TOAST = {
  success: 'bi-check-circle-fill',
  danger: 'bi-exclamation-triangle-fill',
  warning: 'bi-exclamation-circle-fill',
  info: 'bi-info-circle-fill',
}

function mostrarToast(mensaje, tipo = 'success') {
  const pila = $('toastStack')
  if (!pila) return

  const aviso = document.createElement('div')
  aviso.className = `app-toast app-toast-${tipo}`
  aviso.setAttribute('role', tipo === 'danger' ? 'alert' : 'status')
  aviso.innerHTML = `
    <i class="bi ${ICONOS_TOAST[tipo] || ICONOS_TOAST.info}" aria-hidden="true"></i>
    <span>${escapar(mensaje)}</span>`

  pila.appendChild(aviso)
  while (pila.children.length > 3) pila.removeChild(pila.firstElementChild)

  requestAnimationFrame(() => aviso.classList.add('show'))

  window.setTimeout(() => {
    aviso.classList.remove('show')
    window.setTimeout(() => aviso.remove(), 300)
  }, 3400)
}

function limpiarAvisos() {
  document.querySelectorAll('#toastStack .app-toast').forEach((aviso) => aviso.remove())
}

function iniciarReveal() {
  const elementos = document.querySelectorAll('.reveal')
  if (!elementos.length) return

  if (!('IntersectionObserver' in window) || prefiereMenosMovimiento()) {
    elementos.forEach((elemento) => elemento.classList.add('is-visible'))
    return
  }

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return
      entrada.target.classList.add('is-visible')
      observador.unobserve(entrada.target)
    })
  }, { threshold: 0.12, rootMargin: '0px 0px -45px 0px' })

  elementos.forEach((elemento) => observador.observe(elemento))
}

function iniciarInterfaz() {
  iniciarTema()
  iniciarReveal()

  const navbar = $('mainNavbar')
  const actualizarNavbar = () => navbar?.classList.toggle('navbar-scrolled', window.scrollY > 8)
  actualizarNavbar()
  window.addEventListener('scroll', actualizarNavbar, { passive: true })

  const menu = $('menu')
  menu?.querySelectorAll('.nav-link').forEach((enlace) => {
    enlace.addEventListener('click', () => {
      if (!menu.classList.contains('show')) return
      bootstrap.Collapse.getOrCreateInstance(menu).hide()
    })
  })
}


async function cargarProductos() {
  const contenedor = $('listaProductos')
  if (!contenedor) return

  contenedor.innerHTML = `
    <div class="col-12 text-center py-5">
      <div class="spinner-border text-info" role="status"></div>
      <p class="muted mt-3">Consultando inventario...</p>
    </div>`

  try {
    const { data, error } = await supabase
      .from('productos')
      .select('*')
      .order('id', { ascending: true })

    if (error) throw error

    estado.productos = Array.isArray(data) ? data : []
    estado.productosCargados = true
    sincronizarCarritoConProductos()
    aplicarFiltros()
    renderCategoriasCatalogo()
    renderResultadosCatalogo()

    if (obtenerSeleccionVehiculo()) mostrarResultadosVehiculo()
  } catch (error) {
    console.error('Error Supabase (productos):', error)
    estado.productosCargados = true
    estado.productos = []
    estado.productosFiltrados = []
    contenedor.innerHTML = `
      <div class="col-12">
        <div class="empty-state">
          <span class="empty-state-icon"><i class="bi bi-cloud-slash" aria-hidden="true"></i></span>
          <h5>No pudimos cargar el catálogo</h5>
          <p>${escapar(error.message || 'Revisa tu conexión e intenta nuevamente.')}</p>
          <button type="button" class="btn btn-primary-custom" data-reintentar-productos>
            <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Reintentar
          </button>
        </div>
      </div>`

    const total = $('totalProductos')
    const resultado = $('resultadoTexto')
    if (total) total.textContent = '0 productos registrados'
    if (resultado) resultado.textContent = 'Catálogo no disponible'
    const paginacion = $('paginacion')
    if (paginacion) paginacion.innerHTML = ''
    renderCategoriasCatalogo()
    renderResultadosCatalogo()
  }
}

async function cargarDatosVehiculos() {
  let vehiculosReales = []
  let compatibilidades = []
  let errorCompatibilidad = null

  try {
    const consultaVehiculos = await supabase
      .from('vehiculos')
      .select('*')
      .order('marca', { ascending: true })

    if (consultaVehiculos.error) throw consultaVehiculos.error
    vehiculosReales = Array.isArray(consultaVehiculos.data) ? consultaVehiculos.data : []

    if (vehiculosReales.length) {
      const consultaCompatibilidad = await supabase
        .from('compatibilidad')
        .select('*')

      if (consultaCompatibilidad.error) {
        errorCompatibilidad = consultaCompatibilidad.error
      } else {
        compatibilidades = Array.isArray(consultaCompatibilidad.data) ? consultaCompatibilidad.data : []
      }
    }
  } catch (error) {
    console.info('Buscador por vehículo: se usará el catálogo de demostración.', error.message)
    vehiculosReales = []
  }

  if (vehiculosReales.length) {
    estado.vehiculos = vehiculosReales.map((vehiculo) => ({
      id: vehiculo.id,
      marca: String(vehiculo.marca || '').trim(),
      modelo: String(vehiculo.modelo || '').trim(),
      anio: String(vehiculo.anio || '').trim(),
      motor: String(vehiculo.motor || '').trim(),
      categorias: [],
    })).filter((vehiculo) => vehiculo.marca && vehiculo.modelo)

    estado.vehiculosDemo = false
    estado.compatibilidadReal = new Map()

    compatibilidades.forEach((vinculo) => {
      const productoId = String(vinculo.producto_id)
      const vehiculoId = String(vinculo.vehiculo_id)
      if (!estado.compatibilidadReal.has(productoId)) {
        estado.compatibilidadReal.set(productoId, new Set())
      }
      estado.compatibilidadReal.get(productoId).add(vehiculoId)
    })

    mostrarAvisoVehiculos(
      errorCompatibilidad
        ? 'Los vehículos se cargaron desde Supabase, pero la tabla de compatibilidad no está disponible. Los resultados pueden aparecer vacíos.'
        : 'Vehículos cargados desde el catálogo de Supabase. La compatibilidad se basa en los vínculos registrados por el administrador.',
      Boolean(errorCompatibilidad),
    )
  } else {
    estado.vehiculos = VEHICULOS_DEMO
    estado.vehiculosDemo = true
    estado.compatibilidadReal = null
    mostrarAvisoVehiculos(
      'Los datos de compatibilidad reales aún no están configurados. Mostramos un catálogo de vehículos de demostración; usa el código OEM para confirmar la pieza correcta.',
      true,
    )
  }

  inicializarSelectoresVehiculo()
}

function mostrarAvisoVehiculos(texto, esDemo = false) {
  const aviso = $('vehicleDataNotice')
  const contenido = $('vehicleDataNoticeText')
  if (!aviso || !contenido) return

  contenido.textContent = texto
  aviso.hidden = false
  aviso.classList.toggle('is-ok', !esDemo)
}


function iconoCategoria(categoriaId) {
  return CATEGORIAS_POR_ID.get(categoriaId)?.icono || 'bi-box-seam'
}

function nombreCategoria(categoriaId) {
  return CATEGORIAS_POR_ID.get(categoriaId)?.nombre || 'Repuesto'
}

function tarjetaProducto(producto, indice = 0) {
  const stock = Number(producto.stock) || 0
  const agotado = stock <= 0
  const stockClase = agotado ? 'stock-out' : stock <= 5 ? 'stock-low' : 'stock-ok'
  const stockTexto = agotado ? 'Sin stock' : stock <= 5 ? `Últimas ${stock} unidades` : `${stock} unidades disponibles`
  const categoria = clasificarProducto(producto)[0] || 'otros'
  const alternativo = codigoAlternativo(producto)
  const marca = producto.marca ? `<span>Marca: ${escapar(producto.marca)}</span>` : ''
  const alt = alternativo ? `<span>Alt.: ${escapar(alternativo)}</span>` : ''

  return `
    <div class="col-xl-4 col-md-6 product-enter" style="--i:${indice % 9}">
      <article class="product-card">
        <div class="product-media">
          <img class="product-image" ${atributoImagen(producto.imagen_url, producto.nombre)}>
          <span class="product-flag"><i class="bi ${iconoCategoria(categoria)}" aria-hidden="true"></i> ${escapar(nombreCategoria(categoria))}</span>
        </div>
        <div class="product-body">
          <div class="product-meta">
            <span class="quality-badge">${escapar(producto.calidad || 'Sin especificar')}</span>
            <span class="stock ${stockClase}">
              <i class="bi bi-circle-fill" aria-hidden="true"></i>
              ${stockTexto}
            </span>
          </div>

          <h5 class="product-name">${escapar(producto.nombre || 'Repuesto')}</h5>
          <p class="product-code">
            <span>OEM: ${escapar(producto.codigo_oem || 'N/A')}</span>
            <span>Código interno: ${escapar(producto.codigo_interno || 'N/A')}</span>
            ${marca}${alt}
          </p>

          <div class="product-footer">
            <div class="product-price-wrap">
              <span class="product-price">${dinero(producto.precio_publico)}</span>
              <small>IVA incluido</small>
            </div>
            <button type="button" class="btn btn-outline-custom product-detail-btn ver-producto" data-id="${escapar(producto.id)}" aria-label="Ver detalles de ${escapar(producto.nombre || 'repuesto')}">
              <i class="bi bi-eye" aria-hidden="true"></i><span>Detalle</span>
            </button>
          </div>

          <button type="button" class="btn btn-primary-custom w-100 mt-3 agregar-carrito" data-id="${escapar(producto.id)}" ${agotado ? 'disabled' : ''}>
            <i class="bi ${agotado ? 'bi-x-circle' : 'bi-cart-plus'}" aria-hidden="true"></i>
            ${agotado ? 'Sin stock' : 'Agregar al carrito'}
          </button>
        </div>
      </article>
    </div>`
}

function estadoVacioCatalogo(titulo, detalle, icono = 'bi-search') {
  return `
    <div class="col-12">
      <div class="empty-state">
        <span class="empty-state-icon"><i class="bi ${icono}" aria-hidden="true"></i></span>
        <h5>${escapar(titulo)}</h5>
        <p>${escapar(detalle)}</p>
        <button type="button" class="btn btn-primary-custom" data-limpiar-filtros>
          <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Limpiar filtros
        </button>
      </div>
    </div>`
}

function aplicarFiltros() {
  const busqueda = normalizar($('buscarCatalogo')?.value || '')
  const calidad = $('filtroCalidad')?.value || ''
  const stock = $('filtroStock')?.value || ''
  const criterioOrden = $('ordenar')?.value || 'default'

  estado.productosFiltrados = estado.productos.filter((producto) => {
    if (estado.filtroCategoria) {
      const categorias = clasificarProducto(producto)
      if (!categorias.includes(estado.filtroCategoria)) return false
    }

    if (busqueda && !textoProducto(producto).includes(busqueda)) return false

    if (calidad && producto.calidad !== calidad) return false

    const cantidadStock = Number(producto.stock) || 0
    if (stock === 'disponible' && cantidadStock <= 0) return false
    if (stock === 'agotado' && cantidadStock > 0) return false

    return true
  })

  switch (criterioOrden) {
    case 'menor':
      estado.productosFiltrados.sort((a, b) => Number(a.precio_publico || 0) - Number(b.precio_publico || 0))
      break
    case 'mayor':
      estado.productosFiltrados.sort((a, b) => Number(b.precio_publico || 0) - Number(a.precio_publico || 0))
      break
    case 'nombre':
      estado.productosFiltrados.sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es'))
      break
    default:
      break
  }

  estado.paginaActual = 1
  renderProductos()
}

function renderProductos() {
  const contenedor = $('listaProductos')
  if (!contenedor) return

  const totalEl = $('totalProductos')
  const resultadoEl = $('resultadoTexto')
  const paginacion = $('paginacion')

  if (totalEl) {
    totalEl.textContent = `${estado.productos.length} ${estado.productos.length === 1 ? 'producto registrado' : 'productos registrados'}`
  }

  if (!estado.productosCargados) {
    contenedor.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="spinner-border text-info" role="status"></div>
        <p class="muted mt-3">Cargando catálogo...</p>
      </div>`
    if (paginacion) paginacion.innerHTML = ''
    return
  }

  if (!estado.productos.length) {
    contenedor.innerHTML = estadoVacioCatalogo(
      'No hay productos disponibles por el momento',
      'Estamos actualizando el inventario. Vuelve a revisarlo en unos instantes.',
      'bi-box-seam',
    )
    if (resultadoEl) resultadoEl.textContent = 'Sin productos para mostrar'
    if (paginacion) paginacion.innerHTML = ''
    return
  }

  if (!estado.productosFiltrados.length) {
    contenedor.innerHTML = estadoVacioCatalogo(
      'No encontramos resultados',
      'Prueba con otro nombre, código OEM o código alternativo, o quita algunos filtros.',
      'bi-search',
    )
    if (resultadoEl) resultadoEl.textContent = '0 resultados con los filtros actuales'
    if (paginacion) paginacion.innerHTML = ''
    return
  }

  if (resultadoEl) {
    const etiquetas = []
    if (estado.filtroCategoria) etiquetas.push(`categoría: ${nombreCategoria(estado.filtroCategoria)}`)
    const termino = $('buscarCatalogo')?.value.trim()
    if (termino) etiquetas.push(`búsqueda: “${termino}”`)
    const detalle = etiquetas.length ? ` · ${etiquetas.join(' · ')}` : ''
    resultadoEl.textContent = `Mostrando ${estado.productosFiltrados.length} de ${estado.productos.length} resultados${detalle}`
  }

  const inicio = (estado.paginaActual - 1) * estado.productosPorPagina
  const pagina = estado.productosFiltrados.slice(inicio, inicio + estado.productosPorPagina)
  contenedor.innerHTML = pagina.map((producto, indice) => tarjetaProducto(producto, indice)).join('')
  renderPaginacion()
}

function renderPaginacion() {
  const paginacion = $('paginacion')
  if (!paginacion) return

  const totalPaginas = Math.ceil(estado.productosFiltrados.length / estado.productosPorPagina)
  if (totalPaginas <= 1) {
    paginacion.innerHTML = ''
    return
  }

  const anterior = estado.paginaActual > 1
  const siguiente = estado.paginaActual < totalPaginas
  const botones = []

  botones.push(`
    <li class="page-item ${anterior ? '' : 'disabled'}">
      <button type="button" class="page-link" data-pagina="${estado.paginaActual - 1}" aria-label="Página anterior" ${anterior ? '' : 'disabled'}>
        <i class="bi bi-chevron-left" aria-hidden="true"></i>
      </button>
    </li>`)

  for (let pagina = 1; pagina <= totalPaginas; pagina++) {
    botones.push(`
      <li class="page-item ${pagina === estado.paginaActual ? 'active' : ''}">
        <button type="button" class="page-link" data-pagina="${pagina}" ${pagina === estado.paginaActual ? 'aria-current="page"' : ''}>${pagina}</button>
      </li>`)
  }

  botones.push(`
    <li class="page-item ${siguiente ? '' : 'disabled'}">
      <button type="button" class="page-link" data-pagina="${estado.paginaActual + 1}" aria-label="Página siguiente" ${siguiente ? '' : 'disabled'}>
        <i class="bi bi-chevron-right" aria-hidden="true"></i>
      </button>
    </li>`)

  paginacion.innerHTML = botones.join('')
}


function contarPorCategoria() {
  const conteos = new Map(CATEGORIAS_VISIBLES.map((categoria) => [categoria.id, 0]))

  estado.productos.forEach((producto) => {
    clasificarProducto(producto).forEach((categoriaId) => {
      if (conteos.has(categoriaId)) conteos.set(categoriaId, conteos.get(categoriaId) + 1)
    })
  })

  return conteos
}

function renderCategoriasCatalogo() {
  const contenedor = $('categoriasCatalogo')
  if (!contenedor) return

  if (!estado.productosCargados) {
    contenedor.innerHTML = `
      <div class="search-hint" style="grid-column:1/-1;min-height:90px;">
        <i class="bi bi-grid-3x3-gap" aria-hidden="true"></i>
        <span>Cargando categorías...</span>
      </div>`
    return
  }

  const conteos = contarPorCategoria()
  const botones = [`
    <button type="button" class="category-filter ${estado.categoriaCatalogo === '' ? 'is-active' : ''}" data-categoria-catalogo="" aria-pressed="${estado.categoriaCatalogo === ''}" title="Todas las categorías">
      <span class="category-filter-icon"><i class="bi bi-grid-3x3-gap-fill" aria-hidden="true"></i></span>
      <span class="category-filter-name">Todas</span>
      <span class="category-filter-count">${estado.productos.length}</span>
    </button>`]

  CATEGORIAS_VISIBLES.forEach((categoria) => {
    const total = conteos.get(categoria.id) || 0
    botones.push(`
      <button type="button" class="category-filter ${estado.categoriaCatalogo === categoria.id ? 'is-active' : ''}" data-categoria-catalogo="${categoria.id}" aria-pressed="${estado.categoriaCatalogo === categoria.id}" title="${categoria.nombre}">
        <span class="category-filter-icon"><i class="bi ${categoria.icono}" aria-hidden="true"></i></span>
        <span class="category-filter-name">${categoria.nombre}</span>
        <span class="category-filter-count">${total}</span>
      </button>`)
  })

  contenedor.innerHTML = botones.join('')
}

function productosCatalogoFiltrados() {
  const busqueda = normalizar(estado.busquedaCatalogo)

  return estado.productos.filter((producto) => {
    if (estado.categoriaCatalogo && !clasificarProducto(producto).includes(estado.categoriaCatalogo)) {
      return false
    }
    if (busqueda && !textoProducto(producto).includes(busqueda)) return false
    return true
  })
}

function renderResultadosCatalogo() {
  const contenedor = $('resultadosCatalogo')
  const resumen = $('resumenBusquedaCatalogo')
  const botonVerTodos = $('verTodosCatalogo')
  if (!contenedor) return

  if (!estado.productosCargados) {
    contenedor.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="spinner-border text-info" role="status"></div>
        <p class="muted mt-3">Cargando repuestos...</p>
      </div>`
    if (resumen) resumen.textContent = 'Cargando catálogo...'
    if (botonVerTodos) botonVerTodos.classList.add('d-none')
    return
  }

  if (!estado.productos.length) {
    contenedor.innerHTML = `
      <div class="search-hint">
        <i class="bi bi-box-seam" aria-hidden="true"></i>
        <strong>Catálogo sin productos</strong>
        <span>El inventario está vacío por el momento.</span>
      </div>`
    if (resumen) resumen.textContent = '0 productos disponibles'
    if (botonVerTodos) botonVerTodos.classList.add('d-none')
    return
  }

  const resultados = productosCatalogoFiltrados()
  const visibles = resultados.slice(0, 6)

  if (resumen) {
    if (!estado.busquedaCatalogo.trim() && !estado.categoriaCatalogo) {
      resumen.textContent = `Mostrando ${visibles.length} de ${resultados.length} repuestos del catálogo`
    } else {
      const partes = []
      if (estado.busquedaCatalogo.trim()) partes.push(`“${estado.busquedaCatalogo.trim()}”`)
      if (estado.categoriaCatalogo) partes.push(nombreCategoria(estado.categoriaCatalogo))
      resumen.textContent = `${resultados.length} ${resultados.length === 1 ? 'coincidencia' : 'coincidencias'} · ${partes.join(' · ')}`
    }
  }

  if (botonVerTodos) {
    botonVerTodos.classList.toggle('d-none', resultados.length === 0)
  }

  if (!resultados.length) {
    contenedor.innerHTML = `
      <div class="search-hint">
        <i class="bi bi-search" aria-hidden="true"></i>
        <strong>Sin coincidencias</strong>
        <span>Prueba con otro nombre, código OEM, código alternativo o categoría.</span>
        <button type="button" data-limpiar-busqueda-catalogo>Limpiar búsqueda</button>
      </div>`
    return
  }

  contenedor.innerHTML = visibles.map((producto, indice) => tarjetaProducto(producto, indice)).join('')
}

function activarModo(modo, opciones = {}) {
  const esCatalogo = modo === 'catalogo'
  estado.modoBusqueda = esCatalogo ? 'catalogo' : 'vehiculo'

  const tabVehiculo = $('tabVehiculo')
  const tabCatalogo = $('tabCatalogo')
  const panelVehiculo = $('panelVehiculo')
  const panelCatalogo = $('panelCatalogo')

  tabVehiculo?.classList.toggle('is-active', !esCatalogo)
  tabCatalogo?.classList.toggle('is-active', esCatalogo)
  tabVehiculo?.setAttribute('aria-selected', String(!esCatalogo))
  tabCatalogo?.setAttribute('aria-selected', String(esCatalogo))
  if (tabVehiculo) tabVehiculo.tabIndex = esCatalogo ? -1 : 0
  if (tabCatalogo) tabCatalogo.tabIndex = esCatalogo ? 0 : -1

  if (panelVehiculo) panelVehiculo.hidden = esCatalogo
  if (panelCatalogo) panelCatalogo.hidden = !esCatalogo

  if (esCatalogo) {
    renderCategoriasCatalogo()
    renderResultadosCatalogo()
  }

  if (opciones.focus) {
    const tab = esCatalogo ? tabCatalogo : tabVehiculo
    tab?.focus({ preventScroll: true })
  }
}

function limpiarBusquedaCatalogo() {
  estado.busquedaCatalogo = ''
  estado.categoriaCatalogo = ''
  const input = $('buscarPorCatalogo')
  if (input) input.value = ''
  renderCategoriasCatalogo()
  renderResultadosCatalogo()
}

function verCatalogoCompletoDesdeBuscador() {
  const inputPrincipal = $('buscarCatalogo')
  if (inputPrincipal) inputPrincipal.value = estado.busquedaCatalogo
  estado.filtroCategoria = estado.categoriaCatalogo
  aplicarFiltros()
  $('catalogo')?.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' })
  mostrarToast('Filtros aplicados al catálogo completo.', 'info')
}


function verProducto(id) {
  const producto = estado.productos.find((item) => String(item.id) === String(id))
  const detalle = $('productoDetalle')
  const modalEl = $('productoModal')
  if (!producto || !detalle || !modalEl) return

  const stock = Number(producto.stock) || 0
  const agotado = stock <= 0
  const alternativo = codigoAlternativo(producto)
  const categorias = clasificarProducto(producto)

  detalle.innerHTML = `
    <img class="product-detail-image" ${atributoImagen(producto.imagen_url, producto.nombre)}>

    <div class="product-meta mb-3">
      <span class="quality-badge">${escapar(producto.calidad || 'Sin especificar')}</span>
      <span class="stock ${agotado ? 'stock-out' : stock <= 5 ? 'stock-low' : 'stock-ok'}">
        <i class="bi bi-circle-fill" aria-hidden="true"></i>
        ${agotado ? 'Sin stock' : `${stock} unidades disponibles`}
      </span>
    </div>

    <h4 class="fw-bold mb-2">${escapar(producto.nombre || 'Repuesto')}</h4>
    <p class="text-soft mb-3">${escapar(producto.descripcion || 'Repuesto disponible en nuestro catálogo. Revisa los códigos y confirma la compatibilidad antes de comprar.')}</p>

    <div class="row g-2 mb-3">
      <div class="col-sm-6">
        <div class="p-3 rounded-3 h-100" style="background:var(--surface-2);border:1px solid var(--border)">
          <small class="muted d-block">Código OEM</small>
          <strong>${escapar(producto.codigo_oem || 'N/A')}</strong>
        </div>
      </div>
      <div class="col-sm-6">
        <div class="p-3 rounded-3 h-100" style="background:var(--surface-2);border:1px solid var(--border)">
          <small class="muted d-block">Código interno</small>
          <strong>${escapar(producto.codigo_interno || 'N/A')}</strong>
        </div>
      </div>
      ${alternativo ? `
      <div class="col-sm-6">
        <div class="p-3 rounded-3 h-100" style="background:var(--surface-2);border:1px solid var(--border)">
          <small class="muted d-block">Código alternativo</small>
          <strong>${escapar(alternativo)}</strong>
        </div>
      </div>` : ''}
      ${producto.marca ? `
      <div class="col-sm-6">
        <div class="p-3 rounded-3 h-100" style="background:var(--surface-2);border:1px solid var(--border)">
          <small class="muted d-block">Marca</small>
          <strong>${escapar(producto.marca)}</strong>
        </div>
      </div>` : ''}
    </div>

    <div class="detail-compat">
      <strong>Secciones del catálogo</strong>
      <div class="compat-chips">
        ${categorias.map((categoriaId) => `<span class="compat-chip">${escapar(nombreCategoria(categoriaId))}</span>`).join('')}
      </div>
    </div>

    <div class="d-flex align-items-end justify-content-between gap-3 mt-4">
      <div class="product-price-wrap">
        <span class="product-price">${dinero(producto.precio_publico)}</span>
        <small class="muted">IVA incluido</small>
      </div>
    </div>

    <button type="button" class="btn btn-primary-custom w-100 mt-3" data-agregar-detalle="${escapar(producto.id)}" ${agotado ? 'disabled' : ''}>
      <i class="bi ${agotado ? 'bi-x-circle' : 'bi-cart-plus'}" aria-hidden="true"></i>
      ${agotado ? 'Sin stock' : 'Agregar al carrito'}
    </button>`

  bootstrap.Modal.getOrCreateInstance(modalEl).show()
}

function buscarDesdePortada() {
  const termino = ($('buscarOem')?.value || '').trim()
  estado.busquedaCatalogo = termino
  estado.categoriaCatalogo = ''

  const inputPanel = $('buscarPorCatalogo')
  const inputPrincipal = $('buscarCatalogo')
  if (inputPanel) inputPanel.value = termino
  if (inputPrincipal) inputPrincipal.value = termino

  aplicarFiltros()
  activarModo('catalogo')

  $('buscar')?.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' })
  requestAnimationFrame(() => {
    $('buscarPorCatalogo')?.focus({ preventScroll: true })
  })
}

function iniciarEventosCatalogo() {
  const tabVehiculo = $('tabVehiculo')
  const tabCatalogo = $('tabCatalogo')
  const grupoTabs = document.querySelector('.search-mode-grid')

  tabVehiculo?.addEventListener('click', () => activarModo('vehiculo'))
  tabCatalogo?.addEventListener('click', () => activarModo('catalogo'))

  grupoTabs?.addEventListener('keydown', (evento) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(evento.key)) return
    evento.preventDefault()

    let destino = estado.modoBusqueda === 'catalogo' ? 'vehiculo' : 'catalogo'
    if (evento.key === 'Home') destino = 'vehiculo'
    if (evento.key === 'End') destino = 'catalogo'
    activarModo(destino, { focus: true })
  })

  document.addEventListener('click', (evento) => {
    const botonModo = evento.target.closest('[data-ir-modo]')
    if (!botonModo) return
    activarModo(botonModo.dataset.irModo === 'catalogo' ? 'catalogo' : 'vehiculo', { focus: false })
  })

  /* --- Buscador por catálogo --- */
  $('buscarPorCatalogo')?.addEventListener('input', (evento) => {
    estado.busquedaCatalogo = evento.target.value
    renderResultadosCatalogo()
  })

  $('limpiarBusquedaCatalogo')?.addEventListener('click', () => {
    limpiarBusquedaCatalogo()
    $('buscarPorCatalogo')?.focus()
  })

  $('categoriasCatalogo')?.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-categoria-catalogo]')
    if (!boton) return
    estado.categoriaCatalogo = boton.dataset.categoriaCatalogo || ''
    renderCategoriasCatalogo()
    renderResultadosCatalogo()
  })

  $('verTodosCatalogo')?.addEventListener('click', verCatalogoCompletoDesdeBuscador)

 
  $('heroSearch')?.addEventListener('submit', (evento) => {
    evento.preventDefault()
    buscarDesdePortada()
  })

  
  $('buscarCatalogo')?.addEventListener('input', (evento) => {
    const portada = $('buscarOem')
    if (portada) portada.value = evento.target.value
    aplicarFiltros()
  })

  $('filtroCalidad')?.addEventListener('change', aplicarFiltros)
  $('filtroStock')?.addEventListener('change', aplicarFiltros)
  $('ordenar')?.addEventListener('change', aplicarFiltros)

  $('limpiarFiltros')?.addEventListener('click', () => {
    estado.filtroCategoria = ''
    const input = $('buscarCatalogo')
    const portada = $('buscarOem')
    const calidad = $('filtroCalidad')
    const stock = $('filtroStock')
    const orden = $('ordenar')
    if (input) input.value = ''
    if (portada) portada.value = ''
    if (calidad) calidad.value = ''
    if (stock) stock.value = ''
    if (orden) orden.value = 'default'
    aplicarFiltros()
  })

  $('categorias')?.addEventListener('click', (evento) => {
    const tarjeta = evento.target.closest('[data-filtro]')
    if (!tarjeta) return

    estado.filtroCategoria = tarjeta.dataset.filtro || ''
    const input = $('buscarCatalogo')
    const portada = $('buscarOem')
    if (input) input.value = ''
    if (portada) portada.value = ''
    aplicarFiltros()
  })

  $('paginacion')?.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-pagina]')
    if (!boton || boton.disabled) return

    const totalPaginas = Math.ceil(estado.productosFiltrados.length / estado.productosPorPagina)
    const pagina = Number(boton.dataset.pagina)
    if (!Number.isFinite(pagina) || pagina < 1 || pagina > totalPaginas) return

    estado.paginaActual = pagina
    renderProductos()
    $('catalogo')?.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' })
  })

  /* --- Acciones dinámicas (tarjetas, estados vacíos y detalle) --- */
  document.addEventListener('click', (evento) => {
    const reintentar = evento.target.closest('[data-reintentar-productos]')
    if (reintentar) {
      cargarProductos()
      return
    }

    const limpiar = evento.target.closest('[data-limpiar-filtros]')
    if (limpiar) {
      $('limpiarFiltros')?.click()
      return
    }

    const limpiarPanel = evento.target.closest('[data-limpiar-busqueda-catalogo]')
    if (limpiarPanel) {
      limpiarBusquedaCatalogo()
      return
    }

    const agregar = evento.target.closest('.agregar-carrito')
    if (agregar) {
      agregarCarrito(agregar.dataset.id, agregar)
      return
    }

    const detalle = evento.target.closest('.ver-producto')
    if (detalle) {
      verProducto(detalle.dataset.id)
      return
    }

    const agregarDetalle = evento.target.closest('[data-agregar-detalle]')
    if (agregarDetalle) {
      agregarCarrito(agregarDetalle.dataset.agregarDetalle, agregarDetalle)
      bootstrap.Modal.getInstance($('productoModal'))?.hide()
    }
  })
}


function valoresUnicos(valores) {
  return [...new Set(valores.map((valor) => String(valor ?? '').trim()).filter(Boolean))]
}

// "toyota" → "Toyota" solo para mostrar; el value del <option> no cambia.
function titulo(valor) {
  return String(valor ?? '').replace(/(^|[\s-])(\p{L})/gu, (_coincidencia, separador, letra) => separador + letra.toUpperCase())
}

function llenarSelect(select, valores, textoInicial) {
  if (!select) return
  const opciones = valores
    .map((valor) => `<option value="${escapar(valor)}">${escapar(titulo(valor))}</option>`)
    .join('')
  select.innerHTML = `<option value="">${escapar(textoInicial)}</option>${opciones}`
  select.disabled = valores.length === 0
}

function actualizarPasosVehiculo() {
  document.querySelectorAll('.vehicle-step').forEach((paso) => {
    const select = paso.querySelector('select')
    paso.classList.toggle('is-complete', Boolean(select?.value))
  })
}

function obtenerSeleccionVehiculo() {
  const marca = $('vehMarca')?.value || ''
  const modelo = $('vehModelo')?.value || ''
  const anio = $('vehAnio')?.value || ''
  const motor = $('vehMotor')?.value || ''
  return marca && modelo && anio && motor ? { marca, modelo, anio, motor } : null
}

function inicializarSelectoresVehiculo() {
  const marcas = valoresUnicos(estado.vehiculos.map((vehiculo) => vehiculo.marca))
    .sort((a, b) => a.localeCompare(b, 'es'))

  llenarSelect($('vehMarca'), marcas, marcas.length ? 'Selecciona una marca' : 'Sin marcas disponibles')
  llenarSelect($('vehModelo'), [], 'Selecciona una marca')
  llenarSelect($('vehAnio'), [], 'Selecciona un modelo')
  llenarSelect($('vehMotor'), [], 'Selecciona un año')
  actualizarPasosVehiculo()
  resetearResultadosVehiculo()
}

function poblarModelosVehiculo() {
  const marca = $('vehMarca')?.value || ''
  const modelos = valoresUnicos(
    estado.vehiculos.filter((vehiculo) => vehiculo.marca === marca).map((vehiculo) => vehiculo.modelo),
  ).sort((a, b) => a.localeCompare(b, 'es'))

  llenarSelect($('vehModelo'), modelos, marca ? 'Selecciona un modelo' : 'Selecciona una marca')
  llenarSelect($('vehAnio'), [], 'Selecciona un modelo')
  llenarSelect($('vehMotor'), [], 'Selecciona un año')
}

function poblarAniosVehiculo() {
  const marca = $('vehMarca')?.value || ''
  const modelo = $('vehModelo')?.value || ''
  const anios = valoresUnicos(
    estado.vehiculos
      .filter((vehiculo) => vehiculo.marca === marca && vehiculo.modelo === modelo)
      .map((vehiculo) => vehiculo.anio),
  ).sort((a, b) => Number(b) - Number(a))

  llenarSelect($('vehAnio'), anios, modelo ? 'Selecciona un año' : 'Selecciona un modelo')
  llenarSelect($('vehMotor'), [], 'Selecciona un año')
}

function poblarMotoresVehiculo() {
  const marca = $('vehMarca')?.value || ''
  const modelo = $('vehModelo')?.value || ''
  const anio = $('vehAnio')?.value || ''
  const motores = valoresUnicos(
    estado.vehiculos
      .filter((vehiculo) => vehiculo.marca === marca && vehiculo.modelo === modelo && String(vehiculo.anio) === String(anio))
      .map((vehiculo) => vehiculo.motor),
  ).sort((a, b) => a.localeCompare(b, 'es'))

  llenarSelect($('vehMotor'), motores, anio ? 'Selecciona la motorización' : 'Selecciona un año')
}

function vehiculosCoincidentes(seleccion) {
  return estado.vehiculos.filter((vehiculo) => (
    normalizar(vehiculo.marca) === normalizar(seleccion.marca)
    && normalizar(vehiculo.modelo) === normalizar(seleccion.modelo)
    && String(vehiculo.anio).trim() === String(seleccion.anio).trim()
    && normalizar(vehiculo.motor) === normalizar(seleccion.motor)
  ))
}

function productosCompatiblesCon(coincidentes) {
  if (estado.vehiculosDemo) {
    const categorias = new Set(coincidentes.flatMap((vehiculo) => vehiculo.categorias || []))
    if (!categorias.size) return []
    return estado.productos.filter((producto) => (
      clasificarProducto(producto).some((categoriaId) => categorias.has(categoriaId))
    ))
  }

  if (!estado.compatibilidadReal) return []
  const idsVehiculos = new Set(coincidentes.map((vehiculo) => String(vehiculo.id)))

  return estado.productos.filter((producto) => {
    const compatibles = estado.compatibilidadReal.get(String(producto.id))
    if (!compatibles) return false
    for (const id of idsVehiculos) {
      if (compatibles.has(id)) return true
    }
    return false
  })
}

function resetearResultadosVehiculo() {
  const resumen = $('vehiculoResumen')
  const head = $('vehiculoResultadosHead')
  const grid = $('resultadosVehiculo')
  const botonTodos = $('verTodosVehiculo')

  if (resumen) {
    resumen.hidden = true
    resumen.innerHTML = ''
  }
  if (head) head.hidden = true
  if (botonTodos) botonTodos.classList.add('d-none')

  if (grid) {
    grid.innerHTML = `
      <div class="search-hint">
        <i class="bi bi-car-front" aria-hidden="true"></i>
        <strong>Tu vehículo, tus repuestos</strong>
        <span>Selecciona marca, modelo, año y motorización para comenzar.</span>
        <span>¿Prefieres explorar? <button type="button" data-ir-modo="catalogo">Buscar por catálogo</button></span>
      </div>`
  }
}

function mostrarResultadosVehiculo() {
  const seleccion = obtenerSeleccionVehiculo()
  if (!seleccion) {
    resetearResultadosVehiculo()
    return
  }

  const coincidentes = vehiculosCoincidentes(seleccion)
  if (!coincidentes.length) {
    resetearResultadosVehiculo()
    return
  }

  const resumen = $('vehiculoResumen')
  const head = $('vehiculoResultadosHead')
  const texto = $('vehiculoResultadosTexto')
  const grid = $('resultadosVehiculo')
  const botonTodos = $('verTodosVehiculo')
  if (!resumen || !head || !texto || !grid) return

  const nombreVehiculo = `${seleccion.marca} ${seleccion.modelo} ${seleccion.anio} · ${seleccion.motor}`
  resumen.hidden = false
  resumen.innerHTML = `
    <div class="vehicle-summary-icon"><i class="bi bi-car-front-fill" aria-hidden="true"></i></div>
    <div class="vehicle-summary-copy">
      <small>${estado.vehiculosDemo ? 'Vehículo seleccionado · compatibilidad demo' : 'Vehículo seleccionado · compatible'}</small>
      <strong>${escapar(nombreVehiculo)}</strong>
    </div>
    <button type="button" class="btn btn-clear btn-sm" data-reset-vehiculo>
      <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Cambiar
    </button>`

  head.hidden = false
  botonTodos?.classList.remove('d-none')

  if (!estado.productosCargados) {
    texto.innerHTML = 'Buscando repuestos compatibles...'
    grid.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="spinner-border text-info" role="status"></div>
        <p class="muted mt-3">Cargando inventario...</p>
      </div>`
    return
  }

  const compatibles = productosCompatiblesCon(coincidentes)
  const etiqueta = estado.vehiculosDemo ? ' (compatibilidad de demostración)' : ''

  if (!compatibles.length) {
    texto.innerHTML = `No encontramos repuestos compatibles registrados para tu <strong>${escapar(seleccion.marca)} ${escapar(seleccion.modelo)} ${escapar(seleccion.anio)}</strong>${etiqueta}.`
    grid.innerHTML = `
      <div class="search-hint">
        <i class="bi bi-search" aria-hidden="true"></i>
        <strong>Sin compatibilidades registradas</strong>
        <span>Puedes buscar el repuesto por nombre o código en el catálogo completo.</span>
        <button type="button" data-ir-modo="catalogo">Ir a buscar por catálogo</button>
      </div>`
    return
  }

  texto.innerHTML = `Encontramos <strong>${compatibles.length}</strong> ${compatibles.length === 1 ? 'repuesto compatible' : 'repuestos compatibles'} con tu <strong>${escapar(seleccion.marca)} ${escapar(seleccion.modelo)} ${escapar(seleccion.anio)}</strong>${etiqueta}.`
  grid.innerHTML = compatibles.map((producto, indice) => tarjetaProducto(producto, indice)).join('')
}

function resetearVehiculo() {
  const marca = $('vehMarca')
  const modelo = $('vehModelo')
  const anio = $('vehAnio')
  const motor = $('vehMotor')
  if (!marca) return

  const hayMarcas = marca.options.length > 1
  marca.value = ''
  llenarSelect(modelo, [], 'Selecciona una marca')
  llenarSelect(anio, [], 'Selecciona un modelo')
  llenarSelect(motor, [], 'Selecciona un año')
  actualizarPasosVehiculo()
  resetearResultadosVehiculo()
  if (hayMarcas) marca.focus()
}

function iniciarEventosVehiculo() {
  $('vehMarca')?.addEventListener('change', () => {
    poblarModelosVehiculo()
    actualizarPasosVehiculo()
    resetearResultadosVehiculo()
  })

  $('vehModelo')?.addEventListener('change', () => {
    poblarAniosVehiculo()
    actualizarPasosVehiculo()
    resetearResultadosVehiculo()
  })

  $('vehAnio')?.addEventListener('change', () => {
    poblarMotoresVehiculo()
    actualizarPasosVehiculo()
    resetearResultadosVehiculo()
  })

  $('vehMotor')?.addEventListener('change', () => {
    actualizarPasosVehiculo()
    mostrarResultadosVehiculo()
  })

  $('resetVehiculo')?.addEventListener('click', resetearVehiculo)

  $('vehiculoResumen')?.addEventListener('click', (evento) => {
    if (evento.target.closest('[data-reset-vehiculo]')) resetearVehiculo()
  })

  $('verTodosVehiculo')?.addEventListener('click', () => {
    $('limpiarFiltros')?.click()
    $('catalogo')?.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' })
  })
}


function totalesCarrito() {
  const total = estado.carrito.reduce(
    (acumulado, item) => acumulado + Number(item.precio_publico || 0) * Number(item.cantidad || 0),
    0,
  )
  const iva = Math.round(total - total / 1.19)
  return {
    unidades: estado.carrito.reduce((acumulado, item) => acumulado + Number(item.cantidad || 0), 0),
    total,
    iva,
    neto: total - iva,
  }
}

function metodoEntregaSeleccionado() {
  const marcado = document.querySelector('input[name="metodoEntrega"]:checked')
  return marcado && METODOS_ENTREGA[marcado.value] ? marcado.value : null
}

function costoEnvioSegunMetodo(metodo) {
  return metodo === 'despacho' ? COSTO_ENVIO_DOMICILIO : 0
}

// Totales del checkout: el subtotal (neto) y el IVA son los del carrito y el
// costo de envío solo se suma cuando el cliente elige envío a domicilio.
function totalesCheckout(metodo = metodoEntregaSeleccionado() || 'despacho') {
  const base = totalesCarrito()
  const costoEnvio = costoEnvioSegunMetodo(metodo)
  return {
    ...base,
    costoEnvio,
    total: base.total + costoEnvio,
  }
}

function sincronizarCarritoConProductos() {
  if (!estado.productos.length) {
    renderCarrito()
    return
  }

  estado.carrito = estado.carrito.map((item) => {
    const producto = estado.productos.find((p) => String(p.id) === String(item.id))
    if (!producto) return item
    return normalizarItemCarrito({ ...item, ...producto, cantidad: item.cantidad })
  })

  guardarCarrito()
  renderCarrito()
}

function actualizarContadorCarrito(unidades, animar = false) {
  const contador = $('cartCount')
  const boton = $('btnCarrito')
  if (!contador) return

  if (unidades > 0) {
    const texto = String(unidades)
    const cambio = contador.textContent !== texto
    contador.hidden = false
    contador.textContent = texto
    if ((animar || cambio) && !prefiereMenosMovimiento()) {
      contador.classList.remove('cart-count-pop')
      void contador.offsetWidth
      contador.classList.add('cart-count-pop')
    }
  } else {
    contador.hidden = true
    contador.textContent = '0'
    contador.classList.remove('cart-count-pop')
  }

  if (boton) {
    boton.setAttribute(
      'aria-label',
      unidades > 0
        ? `Mi carrito, ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}`
        : 'Mi carrito, vacío',
    )
  }
}

function renderCarrito(opciones = {}) {
  const contenedor = $('cartItems')
  const { unidades, total, iva, neto } = totalesCarrito()

  actualizarContadorCarrito(unidades, Boolean(opciones.animar))

  const nota = $('cartHeaderNote')
  if (nota) {
    nota.textContent = unidades
      ? `${estado.carrito.length} ${estado.carrito.length === 1 ? 'producto' : 'productos'} · ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}`
      : 'Tu carrito está vacío'
  }

  const subtotalEl = $('cartSubtotal')
  const ivaEl = $('cartIva')
  const totalEl = $('cartTotal')
  const botonCompra = $('finalizarCompra')
  if (subtotalEl) subtotalEl.textContent = dinero(neto)
  if (ivaEl) ivaEl.textContent = dinero(iva)
  if (totalEl) totalEl.textContent = dinero(total)
  if (botonCompra) botonCompra.disabled = !unidades

  if (!contenedor) return

  if (!estado.carrito.length) {
    contenedor.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon"><i class="bi bi-bag-x" aria-hidden="true"></i></div>
        <h6>Tu carrito está vacío</h6>
        <p>Agrega repuestos desde el catálogo para verlos aquí.</p>
        <button type="button" class="btn btn-outline-custom ir-catalogo-carrito" data-bs-dismiss="offcanvas" data-bs-target="#carrito">
          Explorar catálogo <i class="bi bi-arrow-right" aria-hidden="true"></i>
        </button>
      </div>`
    return
  }

  contenedor.innerHTML = estado.carrito.map((item) => {
    const stock = Number(item.stock) || 0
    return `
      <article class="cart-item" data-cart-id="${escapar(item.id)}">
        <div class="cart-item-media">
          <img ${atributoImagen(item.imagen_url, item.nombre)}>
        </div>
        <div class="cart-item-info">
          <div class="cart-item-top">
            <div>
              <h6 class="cart-item-name">${escapar(item.nombre)}</h6>
              <span class="cart-item-code">${item.codigo_oem ? `OEM ${escapar(item.codigo_oem)}` : 'Repuesto'}</span>
            </div>
            <button type="button" class="cart-remove" data-cart-remove="${escapar(item.id)}" aria-label="Quitar ${escapar(item.nombre)} del carrito">
              <i class="bi bi-trash3" aria-hidden="true"></i>
            </button>
          </div>
          <div class="cart-item-pricing">
            <div class="cart-qty" role="group" aria-label="Cantidad de ${escapar(item.nombre)}">
              <button type="button" data-cart-action="menos" data-id="${escapar(item.id)}" aria-label="Quitar una unidad" ${item.cantidad <= 1 ? 'disabled' : ''}>
                <i class="bi bi-dash-lg" aria-hidden="true"></i>
              </button>
              <span aria-live="polite">${item.cantidad}</span>
              <button type="button" data-cart-action="mas" data-id="${escapar(item.id)}" aria-label="Agregar una unidad" ${stock > 0 && item.cantidad >= stock ? 'disabled' : ''}>
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
              </button>
            </div>
            <strong class="cart-line-total">${dinero(Number(item.precio_publico || 0) * item.cantidad)}</strong>
          </div>
        </div>
      </article>`
  }).join('')
}

function agregarCarrito(id, boton) {
  const producto = estado.productos.find((item) => String(item.id) === String(id))
  if (!producto) {
    mostrarToast('No encontramos ese repuesto en el catálogo.', 'danger')
    return
  }

  const stock = Number(producto.stock) || 0
  if (stock <= 0) {
    mostrarToast('Este repuesto no tiene stock disponible.', 'warning')
    return
  }

  const existente = estado.carrito.find((item) => String(item.id) === String(id))
  const cantidadActual = existente?.cantidad || 0

  if (cantidadActual >= stock) {
    mostrarToast(`Solo hay ${stock} ${stock === 1 ? 'unidad disponible' : 'unidades disponibles'} de este repuesto.`, 'warning')
    return
  }

  if (existente) {
    existente.cantidad += 1
  } else {
    estado.carrito.push(normalizarItemCarrito({ ...producto, cantidad: 1 }))
  }

  guardarCarrito()
  renderCarrito({ animar: true })
  mostrarToast(`${producto.nombre || 'Repuesto'} agregado al carrito.`, 'success')

  if (boton && !boton.disabled) {
    const contenidoOriginal = boton.innerHTML
    const estabaDeshabilitado = boton.disabled
    boton.classList.add('btn-added')
    boton.innerHTML = '<i class="bi bi-check-lg" aria-hidden="true"></i> Agregado'
    boton.disabled = true
    window.setTimeout(() => {
      if (!boton.isConnected) return
      boton.classList.remove('btn-added')
      boton.innerHTML = contenidoOriginal
      boton.disabled = estabaDeshabilitado
    }, 1250)
  }
}

function eliminarDelCarrito(id, opciones = {}) {
  const item = estado.carrito.find((producto) => String(producto.id) === String(id))
  estado.carrito = estado.carrito.filter((producto) => String(producto.id) !== String(id))
  guardarCarrito()
  renderCarrito({ animar: true })
  if (!opciones.silencioso && item) {
    mostrarToast(`${item.nombre || 'Repuesto'} quitado del carrito.`, 'info')
  }
}

function cambiarCantidadCarrito(id, cambio) {
  const item = estado.carrito.find((producto) => String(producto.id) === String(id))
  if (!item) return

  const stock = Number(item.stock) || 0
  const nuevaCantidad = item.cantidad + cambio

  if (nuevaCantidad <= 0) {
    eliminarDelCarrito(id, { silencioso: true })
    return
  }

  if (nuevaCantidad > stock) {
    mostrarToast(`Solo hay ${stock} ${stock === 1 ? 'unidad disponible' : 'unidades disponibles'} de este repuesto.`, 'warning')
    return
  }

  item.cantidad = nuevaCantidad
  guardarCarrito()
  renderCarrito({ animar: true })
}

function abrirCheckoutDesdeCarrito() {
  if (!estado.carrito.length) {
    mostrarToast('Tu carrito está vacío.', 'warning')
    return
  }

  const offcanvasEl = $('carrito')
  const instancia = offcanvasEl ? bootstrap.Offcanvas.getInstance(offcanvasEl) : null

  if (instancia && offcanvasEl.classList.contains('show')) {
    offcanvasEl.addEventListener('hidden.bs.offcanvas', abrirCheckout, { once: true })
    instancia.hide()
    return
  }

  abrirCheckout()
}

function iniciarEventosCarrito() {
  // al abrir el carrito se retiran los avisos para no tapar el resumen
  $('carrito')?.addEventListener('show.bs.offcanvas', limpiarAvisos)

  $('cartItems')?.addEventListener('click', (evento) => {
    const accion = evento.target.closest('[data-cart-action]')
    if (accion) {
      cambiarCantidadCarrito(accion.dataset.id, accion.dataset.cartAction === 'mas' ? 1 : -1)
      return
    }

    const quitar = evento.target.closest('[data-cart-remove]')
    if (quitar) eliminarDelCarrito(quitar.dataset.cartRemove)
  })

  document.addEventListener('click', (evento) => {
    const explorar = evento.target.closest('.ir-catalogo-carrito')
    if (!explorar) return
    window.setTimeout(() => {
      $('catalogo')?.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' })
    }, 380)
  })

  $('finalizarCompra')?.addEventListener('click', abrirCheckoutDesdeCarrito)
}


const ERRORES_CHECKOUT = {
  checkoutAddress: 'errorAddress',
  checkoutComuna: 'errorComuna',
  checkoutName: 'errorName',
  checkoutEmail: 'errorEmail',
  checkoutCard: 'errorCard',
  checkoutExpiry: 'errorExpiry',
  checkoutCvv: 'errorCvv',
  checkoutDemoCheck: 'errorDemo',
}

let temporizadorPago = null
let contenidoBotonPago = ''

function renderResumenCheckout() {
  const contenedor = $('checkoutSummaryItems')
  const { total, iva, neto, costoEnvio } = totalesCheckout()

  if (contenedor) {
    contenedor.innerHTML = estado.carrito.map((item) => `
      <div class="checkout-summary-item">
        <img ${atributoImagen(item.imagen_url, item.nombre)}>
        <div class="checkout-summary-item-copy">
          <strong>${escapar(item.nombre)}</strong>
          <small>${item.cantidad} × ${dinero(item.precio_publico)}</small>
        </div>
        <span class="checkout-summary-item-total">${dinero(Number(item.precio_publico || 0) * item.cantidad)}</span>
      </div>`).join('')
  }

  const subtotal = $('checkoutSubtotal')
  const ivaEl = $('checkoutIva')
  const envioEl = $('checkoutShipping')
  const totalEl = $('checkoutTotal')
  if (subtotal) subtotal.textContent = dinero(neto)
  if (ivaEl) ivaEl.textContent = dinero(iva)
  if (envioEl) envioEl.textContent = dinero(costoEnvio)
  if (totalEl) totalEl.textContent = dinero(total)
}

function actualizarMetodoEntrega() {
  const metodo = metodoEntregaSeleccionado() || 'despacho'
  const esDespacho = metodo === 'despacho'

  document.querySelectorAll('input[name="metodoEntrega"]').forEach((radio) => {
    radio.closest('.delivery-option')?.classList.toggle('is-selected', radio.checked)
  })

  const panelEnvio = $('panelEnvioDomicilio')
  const panelRetiro = $('panelRetiroTienda')
  if (panelEnvio) panelEnvio.hidden = !esDespacho
  if (panelRetiro) panelRetiro.hidden = esDespacho

  renderResumenCheckout()
}

function actualizarPasosCheckout(completado = false) {
  const pasos = [...document.querySelectorAll('#checkoutModal .checkout-step')]
  pasos.forEach((paso, indice) => {
    paso.classList.toggle('is-done', completado ? indice < 2 : indice === 0)
    paso.classList.toggle('is-active', completado ? indice === 2 : indice === 1)
  })
}

function formatearNumeroTarjeta(valor) {
  return String(valor || '')
    .replace(/\D/g, '')
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, '$1 ')
}

function formatearVencimiento(valor) {
  const digitos = String(valor || '').replace(/\D/g, '').slice(0, 4)
  if (digitos.length <= 2) return digitos
  return `${digitos.slice(0, 2)}/${digitos.slice(2)}`
}

function actualizarPreviewTarjeta() {
  const numero = $('checkoutCard')?.value || ''
  const nombre = $('checkoutName')?.value || ''
  const vencimiento = $('checkoutExpiry')?.value || ''
  const digitos = numero.replace(/\D/g, '')

  const numeroEl = $('demoCardNumber')
  const nombreEl = $('demoCardName')
  const vencimientoEl = $('demoCardExpiry')
  const icono = $('checkoutCardBrand')

  if (numeroEl) {
    numeroEl.textContent = digitos ? formatearNumeroTarjeta(digitos) : '•••• •••• •••• ••••'
  }
  if (nombreEl) {
    nombreEl.textContent = nombre.trim() ? nombre.trim().toUpperCase() : 'NOMBRE DEL TITULAR'
  }
  if (vencimientoEl) {
    vencimientoEl.textContent = vencimiento || 'MM/AA'
  }
  if (icono) {
    icono.className = `bi ${MarcaTarjeta(digitos).icono} card-brand`
  }
}

function limpiarErrorCheckout(campo) {
  const input = $(campo)
  const error = $(ERRORES_CHECKOUT[campo])
  input?.classList.remove('is-invalid')
  error?.classList.remove('visible')
}

function limpiarErroresCheckout() {
  Object.keys(ERRORES_CHECKOUT).forEach(limpiarErrorCheckout)
  const alerta = $('checkoutError')
  if (alerta) {
    alerta.classList.add('d-none')
    alerta.textContent = ''
  }
}

function marcarErrorCheckout(campo, mensaje) {
  const input = $(campo)
  const error = $(ERRORES_CHECKOUT[campo])
  input?.classList.add('is-invalid')
  if (error) {
    error.textContent = mensaje
    error.classList.add('visible')
  }
}

function reiniciarCheckout() {
  const panel = $('checkoutPanel')
  const exito = $('checkoutSuccess')
  const formulario = $('checkoutForm')
  if (panel) panel.hidden = false
  if (exito) exito.hidden = true
  formulario?.reset()
  limpiarErroresCheckout()
  actualizarPasosCheckout(false)
  actualizarPreviewTarjeta()
  actualizarMetodoEntrega()
  estado.comprobantePdf = null
  const descargar = $('descargarComprobante')
  if (descargar) descargar.disabled = true
  const avisoComprobante = $('successReceiptText')
  if (avisoComprobante) avisoComprobante.textContent = 'Tu comprobante en PDF está listo.'
}

function prellenarCheckout() {
  const usuario = estado.usuarioActual
  if (!usuario) return

  const datos = usuario.user_metadata || {}
  const nombre = [datos.nombre, datos.apellido].filter(Boolean).join(' ').trim()
    || datos.full_name
    || datos.name
    || ''

  const email = $('checkoutEmail')
  const titular = $('checkoutName')
  if (email && !email.value) email.value = usuario.email || ''
  if (titular && !titular.value) titular.value = nombre
}

function abrirCheckout() {
  if (!estado.carrito.length) {
    mostrarToast('Agrega al menos un repuesto antes de pagar.', 'warning')
    return
  }

  const modalEl = $('checkoutModal')
  if (!modalEl) return

  reiniciarCheckout()
  renderResumenCheckout()
  prellenarCheckout()
  actualizarPreviewTarjeta()

  bootstrap.Modal.getOrCreateInstance(modalEl).show()
}

function restaurarBotonPago() {
  const boton = $('checkoutSubmit')
  if (!boton) return
  boton.disabled = false
  boton.innerHTML = contenidoBotonPago || '<i class="bi bi-shield-lock" aria-hidden="true"></i> Pagar de forma simulada'
}

function validarCheckout() {
  limpiarErroresCheckout()

  const nombre = ($('checkoutName')?.value || '').trim()
  const email = ($('checkoutEmail')?.value || '').trim()
  const tarjeta = ($('checkoutCard')?.value || '').replace(/\D/g, '')
  const vencimiento = ($('checkoutExpiry')?.value || '').trim()
  const cvv = ($('checkoutCvv')?.value || '').replace(/\D/g, '')
  const aceptaDemo = Boolean($('checkoutDemoCheck')?.checked)
  const metodoEntrega = metodoEntregaSeleccionado() || 'despacho'
  const direccion = ($('checkoutAddress')?.value || '').trim().replace(/\s+/g, ' ')
  const comuna = ($('checkoutComuna')?.value || '').trim().replace(/\s+/g, ' ')
  const referencia = ($('checkoutAddressDetail')?.value || '').trim().replace(/\s+/g, ' ')
  let valido = true

  const fallar = (campo, mensaje) => {
    marcarErrorCheckout(campo, mensaje)
    valido = false
  }

  if (metodoEntrega === 'despacho') {
    if (
      direccion.length < 5
      || !/\d/.test(direccion)
      || !/[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ]/.test(direccion)
    ) {
      fallar('checkoutAddress', 'Ingresa la dirección de entrega con calle y número.')
    }

    if (comuna.length < 3 || !/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ' .-]{3,60}$/.test(comuna)) {
      fallar('checkoutComuna', 'Ingresa la comuna de entrega.')
    }
  }

  if (nombre.length < 3 || !/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ' .-]{3,60}$/.test(nombre)) {
    fallar('checkoutName', 'Ingresa el nombre completo del titular (solo letras y espacios).')
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    fallar('checkoutEmail', 'Ingresa un correo válido, por ejemplo tucorreo@gmail.com.')
  }

  if (!luhnValido(tarjeta)) {
    fallar('checkoutCard', 'Usa una tarjeta válida. Para la demo: 4242 4242 4242 4242.')
  }

  const coincidenciaVencimiento = /^(\d{2})\/(\d{2})$/.exec(vencimiento)
  if (!coincidenciaVencimiento) {
    fallar('checkoutExpiry', 'Ingresa el vencimiento en formato MM/AA.')
  } else {
    const mes = Number(coincidenciaVencimiento[1])
    const anio = 2000 + Number(coincidenciaVencimiento[2])
    const hoy = new Date()
    const mesActual = hoy.getMonth() + 1
    const anioActual = hoy.getFullYear()

    if (mes < 1 || mes > 12) {
      fallar('checkoutExpiry', 'El mes debe estar entre 01 y 12.')
    } else if (anio < anioActual || (anio === anioActual && mes < mesActual)) {
      fallar('checkoutExpiry', 'La fecha de vencimiento debe ser futura.')
    }
  }

  if (!/^\d{3,4}$/.test(cvv)) {
    fallar('checkoutCvv', 'El CVV debe tener 3 o 4 dígitos.')
  }

  if (!aceptaDemo) {
    fallar('checkoutDemoCheck', 'Confirma que entiendes que este pago es una simulación.')
  }

  if (!valido) {
    const primerError = document.querySelector('#checkoutForm .is-invalid')
    primerError?.focus()
    return null
  }

  return {
    nombre,
    email,
    tarjeta,
    vencimiento,
    cvv,
    marca: MarcaTarjeta(tarjeta),
    metodoEntrega,
    direccion: metodoEntrega === 'despacho' ? direccion : '',
    comuna: metodoEntrega === 'despacho' ? comuna : '',
    referencia: metodoEntrega === 'despacho' ? referencia : '',
  }
}

function construirPedido(datos, resumen) {
  const metodo = datos.metodoEntrega
  const config = METODOS_ENTREGA[metodo] || METODOS_ENTREGA.despacho
  const direccion = metodo === 'despacho'
    ? [datos.direccion, datos.comuna, datos.referencia].filter(Boolean).join(', ')
    : TIENDA.direccion
  const ahora = new Date()
  const numero = `AP-DEMO-${ahora.getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`

  return {
    numero,
    fecha: ahora.toISOString(),
    cliente: { nombre: datos.nombre, email: datos.email },
    metodoEntrega: metodo,
    entrega: { metodo, direccion },
    entregaEtiqueta: config.etiqueta,
    entregaEtiquetaCorta: config.etiquetaCorta,
    entregaEtiquetaDireccion: config.etiquetaDireccion,
    entregaIcono: config.icono,
    direccionEntrega: direccion,
    items: estado.carrito.map((item) => {
      const cantidad = Number(item.cantidad) || 0
      const precioUnitario = Number(item.precio_publico) || 0
      return {
        nombre: item.nombre,
        codigo_oem: item.codigo_oem,
        codigo_interno: item.codigo_interno,
        calidad: item.calidad,
        cantidad,
        precio_unitario: precioUnitario,
        subtotal: precioUnitario * cantidad,
      }
    }),
    subtotal: resumen.neto,
    iva: resumen.iva,
    costoEnvio: resumen.costoEnvio,
    total: resumen.total,
    email: datos.email,
    marca: datos.marca.nombre,
    ultimos4: datos.tarjeta.slice(-4),
    unidades: resumen.unidades,
  }
}

function mostrarPedidoCompletado(pedido, comprobante) {
  const numeroEl = $('successOrderNumber')
  const tarjetaEl = $('successCard')
  const totalEl = $('successTotal')
  const emailEl = $('successEmail')
  const metodoEl = $('successDeliveryMethod')
  const entregaTexto = $('successDeliveryText')
  const entregaIcono = $('successDeliveryIcon')
  const descargar = $('descargarComprobante')
  const avisoComprobante = $('successReceiptText')

  if (numeroEl) numeroEl.textContent = pedido.numero
  if (tarjetaEl) tarjetaEl.textContent = `${pedido.marca} •••• ${pedido.ultimos4}`
  if (totalEl) totalEl.textContent = dinero(pedido.total)
  if (emailEl) emailEl.textContent = pedido.email
  if (metodoEl) metodoEl.textContent = pedido.entregaEtiquetaCorta
  if (entregaTexto) entregaTexto.textContent = `${pedido.entregaEtiquetaDireccion}: ${pedido.direccionEntrega}`
  if (entregaIcono) entregaIcono.className = `bi ${pedido.entregaIcono}`
  if (descargar) {
    descargar.disabled = !comprobante
    descargar.title = comprobante ? '' : 'No se pudo generar el comprobante PDF.'
  }
  if (avisoComprobante) {
    avisoComprobante.textContent = comprobante
      ? 'Tu comprobante en PDF está listo.'
      : 'No se pudo generar el comprobante PDF en este navegador.'
  }
}

function descargarComprobantePdf() {
  const comprobante = estado.comprobantePdf
  if (!comprobante?.bytes?.length) {
    mostrarToast('No hay un comprobante disponible. Finaliza una compra para generarlo.', 'warning')
    return
  }

  const blob = new Blob([comprobante.bytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = comprobante.nombre || 'comprobante.pdf'
  enlace.rel = 'noopener'
  enlace.style.display = 'none'
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
  mostrarToast(`Descargando ${comprobante.nombre}`, 'success')
}

function procesarPago(evento) {
  evento.preventDefault()
  if (temporizadorPago) return

  const datos = validarCheckout()
  if (!datos) {
    mostrarToast('Revisa los datos del pago simulado.', 'warning')
    return
  }

  const resumen = totalesCheckout(datos.metodoEntrega)
  if (!resumen.unidades) {
    mostrarToast('Tu carrito está vacío.', 'warning')
    return
  }

  const boton = $('checkoutSubmit')
  contenidoBotonPago = boton?.innerHTML || ''
  if (boton) {
    boton.disabled = true
    boton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Procesando pago de prueba...'
  }

  temporizadorPago = window.setTimeout(() => {
    temporizadorPago = null

    const pedido = construirPedido(datos, resumen)
    estado.pedido = pedido

    let comprobante = null
    try {
      comprobante = {
        bytes: generarComprobantePdf(pedido),
        nombre: nombreArchivoComprobante(pedido.numero),
      }
    } catch (error) {
      console.error('No se pudo generar el comprobante PDF:', error)
    }
    estado.comprobantePdf = comprobante

    mostrarPedidoCompletado(pedido, comprobante)

    const panel = $('checkoutPanel')
    const exito = $('checkoutSuccess')
    if (panel) panel.hidden = true
    if (exito) exito.hidden = false
    actualizarPasosCheckout(true)

    const cuerpoModal = $('checkoutModal')?.querySelector('.modal-body')
    if (cuerpoModal) cuerpoModal.scrollTop = 0

    estado.carrito = []
    guardarCarrito()
    renderCarrito()

    $('checkoutForm')?.reset()
    limpiarErroresCheckout()
    actualizarPreviewTarjeta()
    restaurarBotonPago()

    mostrarToast(
      comprobante
        ? 'Pago de prueba aprobado. Tu comprobante PDF está listo para descargar.'
        : 'Pago de prueba aprobado. No se pudo generar el comprobante PDF.',
      comprobante ? 'success' : 'warning',
    )
  }, 1500)
}

function iniciarEventosCheckout() {
  const direccionLocal = $('pickupStoreAddress')
  if (direccionLocal) direccionLocal.textContent = TIENDA.direccion
  const costoEnvioTexto = $('envioCostoTexto')
  if (costoEnvioTexto) costoEnvioTexto.textContent = `Envío: ${dinero(COSTO_ENVIO_DOMICILIO)}.`
  actualizarMetodoEntrega()

  $('checkoutForm')?.addEventListener('submit', procesarPago)

  document.querySelectorAll('input[name="metodoEntrega"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      actualizarMetodoEntrega()
      limpiarErrorCheckout('checkoutAddress')
      limpiarErrorCheckout('checkoutComuna')
    })
  })

  $('checkoutAddress')?.addEventListener('input', () => {
    limpiarErrorCheckout('checkoutAddress')
  })

  $('checkoutComuna')?.addEventListener('input', () => {
    limpiarErrorCheckout('checkoutComuna')
  })

  $('descargarComprobante')?.addEventListener('click', descargarComprobantePdf)

  $('checkoutCard')?.addEventListener('input', (evento) => {
    evento.target.value = formatearNumeroTarjeta(evento.target.value)
    actualizarPreviewTarjeta()
    limpiarErrorCheckout('checkoutCard')
  })

  $('checkoutName')?.addEventListener('input', () => {
    actualizarPreviewTarjeta()
    limpiarErrorCheckout('checkoutName')
  })

  $('checkoutEmail')?.addEventListener('input', () => {
    limpiarErrorCheckout('checkoutEmail')
  })

  $('checkoutExpiry')?.addEventListener('input', (evento) => {
    evento.target.value = formatearVencimiento(evento.target.value)
    actualizarPreviewTarjeta()
    limpiarErrorCheckout('checkoutExpiry')
  })

  $('checkoutCvv')?.addEventListener('input', (evento) => {
    evento.target.value = evento.target.value.replace(/\D/g, '').slice(0, 4)
    limpiarErrorCheckout('checkoutCvv')
  })

  $('checkoutDemoCheck')?.addEventListener('change', () => {
    limpiarErrorCheckout('checkoutDemoCheck')
  })

  $('checkoutModal')?.addEventListener('show.bs.modal', limpiarAvisos)

  $('checkoutModal')?.addEventListener('shown.bs.modal', () => {
    $('checkoutName')?.focus({ preventScroll: true })
  })

  $('checkoutModal')?.addEventListener('hidden.bs.modal', () => {
    if (temporizadorPago) {
      clearTimeout(temporizadorPago)
      temporizadorPago = null
    }
    restaurarBotonPago()
    reiniciarCheckout()
  })

  $('volverTienda')?.addEventListener('click', () => {
    bootstrap.Modal.getInstance($('checkoutModal'))?.hide()
    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' })
    }, 320)
  })

  $('cerrarCheckout')?.addEventListener('click', () => {
    bootstrap.Modal.getInstance($('checkoutModal'))?.hide()
  })
}



function mostrarAlertaAuth(mensaje, ok = false) {
  const alerta = $('authAlert')
  if (!alerta) return
  alerta.className = `alert alert-${ok ? 'success' : 'danger'} py-2`
  alerta.textContent = mensaje
  alerta.classList.remove('d-none')
}

function limpiarAlertaAuth() {
  const alerta = $('authAlert')
  if (!alerta) return
  alerta.textContent = ''
  alerta.classList.add('d-none')
}

function alternarFormularioAuth(mostrarRegistro, mantenerAlerta = false) {
  if (!mantenerAlerta) limpiarAlertaAuth()
  $('formLogin')?.classList.toggle('d-none', mostrarRegistro)
  $('formRegistro')?.classList.toggle('d-none', !mostrarRegistro)

  const titulo = $('authModalTitle')
  if (titulo) {
    titulo.innerHTML = mostrarRegistro
      ? '<i class="bi bi-person-plus brand-icon" aria-hidden="true"></i> Crear cuenta'
      : '<i class="bi bi-person-circle brand-icon" aria-hidden="true"></i> Iniciar sesión'
  }
}

function nombreVisibleUsuario(user) {
  if (!user) return ''
  const datos = user.user_metadata || {}
  const nombreCompleto = [datos.nombre, datos.apellido].filter(Boolean).join(' ').trim()
  return nombreCompleto
    || datos.full_name
    || datos.name
    || String(user.email || '').split('@')[0]
}

function cerrarMenuAuth() {
  $('authDropdown')?.classList.add('d-none')
  $('btnUser')?.setAttribute('aria-expanded', 'false')
}

function actualizarInterfazAuth(user) {
  estado.usuarioActual = user || null
  const logueado = Boolean(user)

  $('btnLogin')?.classList.toggle('d-none', logueado)
  $('authUser')?.classList.toggle('d-none', !logueado)

  if (logueado) {
    const nombre = nombreVisibleUsuario(user)
    const nombreMenu = $('authUserName')
    const nombreDropdown = $('authMenuName')
    const email = $('authUserEmail')
    if (nombreMenu) nombreMenu.textContent = nombre
    if (nombreDropdown) nombreDropdown.textContent = nombre
    if (email) email.textContent = user.email || ''
    $('btnUser')?.setAttribute('aria-label', `Cuenta de ${nombre}`)
  } else {
    if ($('authUserName')) $('authUserName').textContent = ''
    if ($('authMenuName')) $('authMenuName').textContent = ''
    if ($('authUserEmail')) $('authUserEmail').textContent = ''
    cerrarMenuAuth()
  }
}

function traducirErrorAuth(mensaje) {
  const texto = String(mensaje || '').toLowerCase()
  if (texto.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (texto.includes('email not confirmed')) return 'Debes confirmar tu correo antes de iniciar sesión.'
  if (texto.includes('user already registered')) return 'Ya existe una cuenta con este correo.'
  if (texto.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (texto.includes('unable to validate email') || texto.includes('invalid email')) return 'Ingresa un correo electrónico válido.'
  if (texto.includes('rate limit') || texto.includes('too many requests')) return 'Demasiados intentos. Espera un momento e intenta nuevamente.'
  return mensaje || 'Ocurrió un error. Intenta nuevamente.'
}

function iniciarEventosAuth() {
  const authModalEl = $('authModal')

  $('btnUser')?.addEventListener('click', (evento) => {
    evento.stopPropagation()
    const dropdown = $('authDropdown')
    const abierto = dropdown ? !dropdown.classList.contains('d-none') : false
    if (abierto) {
      cerrarMenuAuth()
    } else {
      dropdown?.classList.remove('d-none')
      $('btnUser')?.setAttribute('aria-expanded', 'true')
    }
  })

  document.addEventListener('click', (evento) => {
    if (!$('authUser')?.contains(evento.target)) cerrarMenuAuth()
  })

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') cerrarMenuAuth()
  })

  $('btnPanelAdmin')?.addEventListener('click', async () => {
    const usuario = estado.usuarioActual
    if (!usuario) return

    cerrarMenuAuth()
    const boton = $('btnPanelAdmin')
    if (boton) boton.disabled = true

    try {
      const { data, error } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', usuario.id)
        .maybeSingle()

      if (error) {
        console.error('No se pudieron verificar los permisos de administrador:', error)
        mostrarToast('No pudimos verificar tus permisos. Intenta de nuevo.', 'warning')
      } else if (data) {
        location.href = 'Admin.html'
      } else {
        mostrarToast('No eres administrador.', 'danger')
      }
    } catch (error) {
      console.error('No se pudieron verificar los permisos de administrador:', error)
      mostrarToast('No pudimos verificar tus permisos. Intenta de nuevo.', 'warning')
    } finally {
      if (boton) boton.disabled = false
    }
  })

  $('irRegistro')?.addEventListener('click', () => alternarFormularioAuth(true))
  $('btnGoogleLogin')?.addEventListener('click', async () => {
  limpiarAlertaAuth()

  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    })

    if (error) {
      mostrarAlertaAuth(error.message)
    }
  } catch (error) {
    console.error('Error con Google:', error)
    mostrarAlertaAuth('No se pudo iniciar sesión con Google.')
  }
})
  $('irLogin')?.addEventListener('click', () => alternarFormularioAuth(false))

  authModalEl?.addEventListener('show.bs.modal', () => alternarFormularioAuth(false))

  $('formLogin')?.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    limpiarAlertaAuth()

    const email = ($('loginEmail')?.value || '').trim()
    const password = $('loginPassword')?.value || ''
    const boton = $('btnLoginSubmit')

    if (boton) {
      boton.disabled = true
      boton.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Ingresando...'
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        mostrarAlertaAuth(traducirErrorAuth(error.message))
      } else {
        $('formLogin')?.reset()
        bootstrap.Modal.getOrCreateInstance(authModalEl).hide()
      }
    } catch (error) {
      console.error('Error al iniciar sesión:', error)
      mostrarAlertaAuth('No pudimos iniciar sesión. Revisa tu conexión e intenta nuevamente.')
    } finally {
      if (boton) {
        boton.disabled = false
        boton.innerHTML = '<i class="bi bi-box-arrow-in-right" aria-hidden="true"></i> Ingresar'
      }
    }
  })

  $('formRegistro')?.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    limpiarAlertaAuth()

    const nombre = ($('regNombre')?.value || '').trim()
    const apellido = ($('regApellido')?.value || '').trim()
    const email = ($('regEmail')?.value || '').trim()
    const password = $('regPassword')?.value || ''
    const boton = $('btnRegistroSubmit')

    if (boton) {
      boton.disabled = true
      boton.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Creando cuenta...'
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { nombre, apellido } },
      })

      if (error) {
        mostrarAlertaAuth(traducirErrorAuth(error.message))
      } else if (data.session) {
        $('formRegistro')?.reset()
        bootstrap.Modal.getOrCreateInstance(authModalEl).hide()
      } else if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
        alternarFormularioAuth(false)
        mostrarAlertaAuth('Ya existe una cuenta con este correo. Inicia sesión.')
      } else {
        alternarFormularioAuth(false, true)
        mostrarAlertaAuth('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.', true)
      }
    } catch (error) {
      console.error('Error al crear la cuenta:', error)
      mostrarAlertaAuth('No pudimos crear la cuenta. Revisa tu conexión e intenta nuevamente.')
    } finally {
      if (boton) {
        boton.disabled = false
        boton.innerHTML = '<i class="bi bi-person-plus" aria-hidden="true"></i> Crear cuenta'
      }
    }
  })

  $('btnLogout')?.addEventListener('click', async () => {
    cerrarMenuAuth()
    try {
      const { error } = await supabase.auth.signOut()
      if (error) console.error('Error al cerrar sesión:', error)
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
    }
  })

  supabase.auth.getSession()
    .then(({ data }) => actualizarInterfazAuth(data.session?.user || null))
    .catch((error) => console.error('No se pudo recuperar la sesión:', error))

  supabase.auth.onAuthStateChange((_evento, session) => {
    actualizarInterfazAuth(session?.user || null)
  })
}



function iniciarRespaldoCatalogo() {
  window.setTimeout(() => {
    const contenedor = $('listaProductos')
    if (!contenedor) return
    if (estado.productosCargados || !contenedor.querySelector('.spinner-border')) return

    contenedor.innerHTML = `
      <div class="col-12">
        <div class="empty-state">
          <span class="empty-state-icon"><i class="bi bi-box-seam" aria-hidden="true"></i></span>
          <h5>No hay productos disponibles por el momento</h5>
          <p>Estamos actualizando el inventario. Vuelve a revisarlo en unos instantes.</p>
          <button type="button" class="btn btn-primary-custom" data-reintentar-productos>
            <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Reintentar
          </button>
        </div>
      </div>`

    const total = $('totalProductos')
    const resultado = $('resultadoTexto')
    const paginacion = $('paginacion')
    if (total) total.textContent = '0 productos registrados'
    if (resultado) resultado.textContent = 'Sin productos para mostrar'
    if (paginacion) paginacion.innerHTML = ''
  }, 8000)
}

function iniciar() {
  iniciarRespaldoImagenes()
  iniciarInterfaz()
  iniciarEventosCatalogo()
  iniciarEventosVehiculo()
  iniciarEventosCarrito()
  iniciarEventosCheckout()
  iniciarEventosAuth()

  renderCarrito()
  activarModo('vehiculo')
  iniciarRespaldoCatalogo()

  cargarProductos()
  cargarDatosVehiculos()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', iniciar, { once: true })
} else {
  iniciar()
}
