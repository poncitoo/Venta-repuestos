import { supabase } from './conexion.js'

let adminVerificado = false

async function verificarAdmin() {
  const accesoDenegado = document.getElementById('accesoDenegado')

  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    if (sessionError) throw sessionError
    if (!session) {
      location.href = 'index.html'
      return false
    }

    const { data, error } = await supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (error) throw error
    if (!data) {
      if (accesoDenegado) accesoDenegado.hidden = false
      return false
    }

    return true
  } catch (error) {
    console.error('No se pudo verificar el acceso de administrador:', error)
    if (accesoDenegado) accesoDenegado.hidden = false
    return false
  }
}

const el = {
  msg: document.getElementById('msg'),
  resumenLinea: document.getElementById('resumenLinea'),
  formProd: document.getElementById('formProd'),
  formEditarProd: document.getElementById('formEditarProd'),
  modalEditar: document.getElementById('modalEditar'),
  formVeh: document.getElementById('formVeh'),
  formComp: document.getElementById('formComp'),
  cuerpoTabla: document.getElementById('cuerpoTabla'),
  buscarProd: document.getElementById('buscarProd'),
  listaVeh: document.getElementById('listaVeh'),
  listaComp: document.getElementById('listaComp'),
  selProd: document.getElementById('selProd'),
  selVeh: document.getElementById('selVeh'),
  contadorAdmin: document.getElementById('contadorAdmin'),
  archivo: document.getElementById('archivo'),
  btnSubir: document.getElementById('btnSubir'),
  btnReset: document.getElementById('btnReset'),
  codInt: document.getElementById('codInt'),
  codOem: document.getElementById('codOem'),
  nombre: document.getElementById('nombre'),
  calidad: document.getElementById('calidad'),
  pPublico: document.getElementById('pPublico'),
  pTaller: document.getElementById('pTaller'),
  stock: document.getElementById('stock'),
  imgUrl: document.getElementById('imgUrl'),
  editId: document.getElementById('editId'),
  editCodInt: document.getElementById('editCodInt'),
  editCodOem: document.getElementById('editCodOem'),
  editNombre: document.getElementById('editNombre'),
  editCalidad: document.getElementById('editCalidad'),
  editPPublico: document.getElementById('editPPublico'),
  editPTaller: document.getElementById('editPTaller'),
  editStock: document.getElementById('editStock'),
  editImgUrl: document.getElementById('editImgUrl'),
  marca: document.getElementById('marca'),
  modelo: document.getElementById('modelo'),
  anio: document.getElementById('anio'),
  motor: document.getElementById('motor')
}

const modalEdicion = el.modalEditar && window.bootstrap
  ? new window.bootstrap.Modal(el.modalEditar)
  : null

const state = {
  productos: [],
  vehiculos: [],
  compatibilidades: [],
  filtro: ''
}

const dinero = (v) => Number(v || 0).toLocaleString('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0
})

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]))

const imgSegura = (url) => {
  const s = String(url ?? '').trim()
  const fallback = 'https://placehold.co/120x80/f1f5f9/64748b?text=Img'
  if (!s) return fallback
  if (s.startsWith('./') || s.startsWith('/')) return s
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=\s]+$/.test(s)) {
    return s.replace(/\s+/g, '')
  }
  try {
    const u = new URL(s)
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.href
  } catch {}
  return fallback
}

const claseStock = (n) => {
  const cant = Number(n ?? 0)
  if (cant <= 0) return 's-out'
  if (cant <= 3) return 's-low'
  return 's-ok'
}

function avisar(texto, ok = true) {
  el.msg.className = `alert alert-${ok ? 'info' : 'danger'} py-2 mb-4`
  el.msg.textContent = texto
  el.msg.classList.remove('d-none')
}

async function correrYActualizar(op, textoOk) {
  const { error } = await op
  if (error) return avisar(error.message, false)
  if (textoOk) avisar(textoOk)
  await cargarTodo()
}

async function cargarTodo() {
  if (!adminVerificado) return

  const [rProd, rVeh, rComp] = await Promise.all([
    supabase.from('productos').select('*').order('id', { ascending: true }),
    supabase.from('vehiculos').select('*').order('id', { ascending: true }),
    supabase.from('compatibilidad').select('*').order('id', { ascending: true })
  ])

  const err = rProd.error || rVeh.error || rComp.error
  if (err) return avisar(`Error al cargar datos: ${err.message}`, false)

  state.productos = rProd.data || []
  state.vehiculos = rVeh.data || []
  state.compatibilidades = rComp.data || []
  renderTodo()
}

function renderResumen() {
  if (!el.resumenLinea) return
  const sinStock = state.productos.filter(p => Number(p.stock ?? 0) <= 0).length
  const bajo = state.productos.filter(p => {
    const s = Number(p.stock ?? 0)
    return s > 0 && s <= 3
  }).length
  el.resumenLinea.textContent =
    `${state.productos.length} repuestos · ${bajo} stock bajo · ${sinStock} sin stock · ${state.vehiculos.length} vehículos`
}

function filtrados() {
  const q = state.filtro.trim().toLowerCase()
  if (!q) return state.productos
  return state.productos.filter(p =>
    String(p.codigo_interno || '').toLowerCase().includes(q) ||
    String(p.codigo_oem || '').toLowerCase().includes(q) ||
    String(p.nombre || '').toLowerCase().includes(q)
  )
}

function renderSelects() {
  el.selProd.innerHTML = state.productos.length
    ? state.productos.map(p => `<option value="${esc(p.id)}">${esc(p.codigo_interno || p.id)} — ${esc(p.nombre)}</option>`).join('')
    : '<option value="">Sin repuestos</option>'

  el.selVeh.innerHTML = state.vehiculos.length
    ? state.vehiculos.map(v => `<option value="${esc(v.id)}">${esc(v.marca)} ${esc(v.modelo)} (${esc(v.anio)})</option>`).join('')
    : '<option value="">Sin vehículos</option>'
}

function renderProductos() {
  const lista = filtrados()
  if (el.contadorAdmin) {
    el.contadorAdmin.textContent = state.filtro.trim()
      ? `${lista.length}/${state.productos.length}`
      : `${lista.length}`
  }

  el.cuerpoTabla.innerHTML = lista.length
    ? lista.map(p => `
      <tr>
        <td>
          <img src="${esc(imgSegura(p.imagen_url))}" class="thumb" alt="${esc(p.nombre)}"
               onerror="this.onerror=null;this.src='https://placehold.co/120x80/f1f5f9/64748b?text=Img'">
        </td>
        <td class="mono">${esc(p.codigo_interno || '')}</td>
        <td class="mono">${esc(p.codigo_oem || '')}</td>
        <td>${esc(p.nombre || '')}</td>
        <td><span class="calidad-tag ${p.calidad === 'Original' ? 'is-orig' : ''}">${esc(p.calidad || '')}</span></td>
        <td class="text-end mono">${dinero(p.precio_publico)}</td>
        <td class="text-end mono">${dinero(p.precio_taller)}</td>
        <td class="text-end mono ${claseStock(p.stock)}">${esc(p.stock ?? 0)}</td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn-txt me-2" data-editar="${esc(p.id)}">Editar</button>
          <button type="button" class="btn-txt danger" data-borrar-p="${esc(p.id)}">Borrar</button>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="9" class="text-center hint py-4">Sin resultados.</td></tr>'
}

function renderVehiculos() {
  el.listaVeh.innerHTML = state.vehiculos.length
    ? state.vehiculos.map(v => `
      <li>
        <span>${esc(v.marca)} ${esc(v.modelo)} <span class="hint mono">(${esc(v.anio)})</span> · <span class="hint">${esc(v.motor)}</span></span>
        <button type="button" class="btn-txt danger" data-borrar-v="${esc(v.id)}" aria-label="Eliminar">Quitar</button>
      </li>`).join('')
    : '<li class="hint">Sin vehículos.</li>'
}

function renderCompatibilidades() {
  el.listaComp.innerHTML = state.compatibilidades.length
    ? state.compatibilidades.map(c => {
      const p = state.productos.find(x => String(x.id) === String(c.producto_id))
      const v = state.vehiculos.find(x => String(x.id) === String(c.vehiculo_id))
      const prodTxt = p ? `${p.codigo_interno || p.id} · ${p.nombre}` : `#${c.producto_id}`
      const vehTxt = v ? `${v.marca} ${v.modelo} ${v.anio}` : `#${c.vehiculo_id}`
      return `
        <li>
          <span><span class="mono">${esc(prodTxt)}</span> <span class="hint">→</span> ${esc(vehTxt)}</span>
          <button type="button" class="btn-txt danger" data-borrar-c="${esc(c.id)}" aria-label="Quitar">Quitar</button>
        </li>`
    }).join('')
    : '<li class="hint">Sin vínculos.</li>'
}

function renderTodo() {
  renderResumen()
  renderSelects()
  renderProductos()
  renderVehiculos()
  renderCompatibilidades()
}

function abrirModalEditar(p) {
  el.editId.value = p.id
  el.editCodInt.value = p.codigo_interno || ''
  el.editCodOem.value = p.codigo_oem || ''
  el.editNombre.value = p.nombre || ''
  el.editCalidad.value = p.calidad || 'Original'
  el.editPPublico.value = p.precio_publico ?? 0
  el.editPTaller.value = p.precio_taller ?? 0
  el.editStock.value = p.stock ?? 0
  el.editImgUrl.value = p.imagen_url || ''
  modalEdicion?.show()
}

el.buscarProd?.addEventListener('input', (e) => {
  state.filtro = e.target.value
  renderProductos()
})

el.btnReset?.addEventListener('click', () => el.formProd.reset())

el.formProd.addEventListener('submit', async (e) => {
  e.preventDefault()
  const datos = {
    codigo_interno: el.codInt.value.trim(),
    codigo_oem: el.codOem.value.trim(),
    nombre: el.nombre.value.trim(),
    calidad: el.calidad.value,
    precio_publico: Number(el.pPublico.value) || 0,
    precio_taller: Number(el.pTaller.value) || 0,
    stock: Number(el.stock.value) || 0,
    imagen_url: el.imgUrl.value.trim() || null
  }

  const { error } = await supabase.from('productos').insert([datos])
  if (error) return avisar(error.message, false)

  avisar('Repuesto guardado.')
  el.formProd.reset()
  await cargarTodo()
})

el.formEditarProd?.addEventListener('submit', async (e) => {
  e.preventDefault()
  const id = Number(el.editId.value)
  if (!id) return

  const datos = {
    codigo_interno: el.editCodInt.value.trim(),
    codigo_oem: el.editCodOem.value.trim(),
    nombre: el.editNombre.value.trim(),
    calidad: el.editCalidad.value,
    precio_publico: Number(el.editPPublico.value) || 0,
    precio_taller: Number(el.editPTaller.value) || 0,
    stock: Number(el.editStock.value) || 0,
    imagen_url: el.editImgUrl.value.trim() || null
  }

  const { error } = await supabase.from('productos').update(datos).eq('id', id)
  if (error) return avisar(error.message, false)

  modalEdicion?.hide()
  avisar('Cambios guardados.')
  await cargarTodo()
})

el.cuerpoTabla.addEventListener('click', async (e) => {
  const btnEditar = e.target.closest('[data-editar]')
  if (btnEditar) {
    const prod = state.productos.find(x => String(x.id) === String(btnEditar.dataset.editar))
    if (prod) abrirModalEditar(prod)
    return
  }

  const btnBorrar = e.target.closest('[data-borrar-p]')
  if (btnBorrar) {
    await correrYActualizar(
      supabase.from('productos').delete().eq('id', Number(btnBorrar.dataset.borrarP)),
      'Repuesto eliminado.'
    )
  }
})

el.formVeh.addEventListener('submit', async (e) => {
  e.preventDefault()
  const { error } = await supabase.from('vehiculos').insert([{
    marca: el.marca.value.trim(),
    modelo: el.modelo.value.trim(),
    anio: Number(el.anio.value) || 0,
    motor: el.motor.value.trim()
  }])
  if (error) return avisar(error.message, false)
  el.formVeh.reset()
  avisar('Vehículo agregado.')
  await cargarTodo()
})

el.listaVeh.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-borrar-v]')
  if (!btn) return
  await correrYActualizar(
    supabase.from('vehiculos').delete().eq('id', Number(btn.dataset.borrarV)),
    'Vehículo eliminado.'
  )
})

el.formComp.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (!el.selProd.value || !el.selVeh.value) {
    return avisar('Selecciona repuesto y vehículo.', false)
  }

  const yaExiste = state.compatibilidades.some(c =>
    String(c.producto_id) === String(el.selProd.value) &&
    String(c.vehiculo_id) === String(el.selVeh.value)
  )
  if (yaExiste) return avisar('Esa compatibilidad ya existe.', false)

  await correrYActualizar(
    supabase.from('compatibilidad').insert([{
      producto_id: Number(el.selProd.value),
      vehiculo_id: Number(el.selVeh.value)
    }]),
    'Vínculo guardado.'
  )
})

el.listaComp.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-borrar-c]')
  if (!btn) return
  await correrYActualizar(
    supabase.from('compatibilidad').delete().eq('id', Number(btn.dataset.borrarC)),
    'Vínculo eliminado.'
  )
})

el.btnSubir?.addEventListener('click', async () => {
  const archivo = el.archivo?.files?.[0]
  if (!archivo) return avisar('Elige un archivo.', false)

  try {
    const libro = XLSX.read(await archivo.arrayBuffer())
    const filas = XLSX.utils.sheet_to_json(libro.Sheets[libro.SheetNames[0]])
    if (!filas.length) return avisar('El archivo está vacío.', false)

    let listos = 0
    for (const f of filas) {
      if (!f.codigo_interno) continue
      const codLimpio = String(f.codigo_interno).trim()
      const actual = state.productos.find(p => String(p.codigo_interno).toLowerCase() === codLimpio.toLowerCase())

      const op = actual
        ? supabase.from('productos').update({
            precio_publico: f.precio_publico !== undefined ? Number(f.precio_publico) : actual.precio_publico,
            precio_taller: f.precio_taller !== undefined ? Number(f.precio_taller) : actual.precio_taller,
            stock: f.stock !== undefined ? Number(f.stock) : actual.stock
          }).eq('id', actual.id)
        : supabase.from('productos').insert([{
            codigo_interno: codLimpio,
            codigo_oem: String(f.codigo_oem || '').trim(),
            nombre: String(f.nombre || 'Sin nombre').trim(),
            calidad: String(f.calidad || 'Original').trim(),
            precio_publico: Number(f.precio_publico || 0),
            precio_taller: Number(f.precio_taller || 0),
            stock: Number(f.stock || 0),
            imagen_url: f.imagen_url ? String(f.imagen_url).trim() : null
          }])

      const { error } = await op
      if (!error) listos++
    }

    avisar(`Listo: ${listos} filas procesadas.`)
    await cargarTodo()
  } catch (err) {
    avisar(`Error al leer el archivo: ${err.message}`, false)
  }
})

/* =========================================================
   RF16 · Gestión de pedidos (solo panel administrativo)
   ========================================================= */

const elPed = {
  tabInventario: document.getElementById('tabInventario'),
  tabPedidos: document.getElementById('tabPedidos'),
  vistaInventario: document.getElementById('vistaInventario'),
  vistaPedidos: document.getElementById('vistaPedidos'),
  crumbActual: document.getElementById('crumbActual'),
  badgePedidos: document.getElementById('badgePedidos'),
  resumenPedidos: document.getElementById('resumenPedidos'),
  msgPedidos: document.getElementById('msgPedidos'),
  avisoEsquema: document.getElementById('avisoEsquemaPedidos'),
  buscarPedido: document.getElementById('buscarPedido'),
  filtrosEstado: document.getElementById('filtrosEstado'),
  contadorPedidos: document.getElementById('contadorPedidos'),
  btnActualizarPedidos: document.getElementById('btnActualizarPedidos'),
  cuerpoPedidos: document.getElementById('cuerpoPedidos'),
  toastsPedidos: document.getElementById('toastsPedidos'),
  modalDetallePedido: document.getElementById('modalDetallePedido'),
  tituloDetallePedido: document.getElementById('tituloDetallePedido'),
  detallePedidoBody: document.getElementById('detallePedidoBody'),
  detalleEstadoSelect: document.getElementById('detalleEstadoSelect')
}

const statePedidos = {
  pedidos: [],
  cargando: false,
  listo: false,
  error: null,
  modo: null,
  filtroTexto: '',
  filtroEstado: 'todos',
  vistaActiva: 'inventario',
  detalleId: null
}

const ESTADOS_PEDIDO = [
  { valor: 'pendiente', etiqueta: 'Pendiente' },
  { valor: 'en_preparacion', etiqueta: 'En preparación' },
  { valor: 'listo_para_retiro', etiqueta: 'Listo para retiro' },
  { valor: 'despachado', etiqueta: 'Despachado' }
]

const CAMPOS_PEDIDO_BASE = 'id, usuario_id, estado, total, entrega'
const CAMPOS_PEDIDO_EXTENDIDO = `${CAMPOS_PEDIDO_BASE}, vehiculo_id, detalle_json`
const CAMPOS_PEDIDO_COMPLETO = `${CAMPOS_PEDIDO_EXTENDIDO}, creado_en, cliente_nombre, cliente_email, cliente_telefono, direccion_entrega, notas, usuarios(nombre, email)`

const modalDetalle = elPed.modalDetallePedido && window.bootstrap
  ? new window.bootstrap.Modal(elPed.modalDetallePedido)
  : null

const formatoFecha = new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })
const formatoHora = new Intl.DateTimeFormat('es-CL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

const normalizarTexto = (v) => String(v ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim()

function normalizarEstado(estado) {
  const clave = normalizarTexto(estado).replace(/[\s-]+/g, '_')
  if (!clave) return null
  if (['pendiente', 'pendientes', 'pending', 'nuevo', 'nueva'].includes(clave)) return 'pendiente'
  if (['en_preparacion', 'preparacion', 'preparando', 'en_proceso'].includes(clave)) return 'en_preparacion'
  if (['listo_para_retiro', 'listo_retiro', 'listo', 'listo_para_retirar'].includes(clave)) return 'listo_para_retiro'
  if (['despachado', 'despachada', 'enviado', 'enviada'].includes(clave)) return 'despachado'
  return null
}

function etiquetaEstado(estado) {
  const norm = normalizarEstado(estado)
  const encontrado = ESTADOS_PEDIDO.find(e => e.valor === norm)
  return encontrado ? encontrado.etiqueta : (String(estado ?? '').trim() || 'Sin estado')
}

function claseEstado(estado) {
  const norm = normalizarEstado(estado)
  return norm ? `estado-${norm}` : 'estado-desconocido'
}

function normalizarEntrega(entrega) {
  const clave = normalizarTexto(entrega)
  if (!clave) return { tipo: 'sin_dato', etiqueta: 'Sin especificar', icono: 'bi-question-circle' }
  if (clave.includes('retir') || clave.includes('tienda') || clave.includes('presencial')) {
    return { tipo: 'retiro', etiqueta: 'Retiro', icono: 'bi-shop' }
  }
  if (clave.includes('despach') || clave.includes('envio') || clave.includes('domicilio') || clave.includes('delivery') || clave.includes('courier')) {
    return { tipo: 'despacho', etiqueta: 'Despacho', icono: 'bi-truck' }
  }
  return { tipo: 'otro', etiqueta: String(entrega).trim() || 'Sin especificar', icono: 'bi-box-seam' }
}

function parsearFecha(valor) {
  if (!valor) return null
  const fecha = new Date(valor)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

function partesFecha(valor) {
  const fecha = parsearFecha(valor)
  if (!fecha) return null
  return {
    dia: formatoFecha.format(fecha).replace(/\./g, ''),
    hora: formatoHora.format(fecha)
  }
}

const numeroPedido = (id) => `#${String(id ?? '').padStart(4, '0')}`

const plural = (n, singular, pluralForma) => `${n} ${n === 1 ? singular : pluralForma}`

function esErrorDeEsquema(error) {
  if (!error) return false
  const codigo = String(error.code || '')
  const mensaje = String(error.message || '').toLowerCase()
  return ['42703', '42P01', 'PGRST200', 'PGRST204', 'PGRST205'].includes(codigo)
    || mensaje.includes('does not exist')
    || mensaje.includes('schema cache')
    || mensaje.includes('could not find')
}

function contarEstadosPedidos(lista) {
  const conteo = { pendiente: 0, en_preparacion: 0, listo_para_retiro: 0, despachado: 0, desconocido: 0 }
  lista.forEach(p => {
    const norm = normalizarEstado(p.estado)
    if (norm) conteo[norm]++
    else conteo.desconocido++
  })
  return conteo
}

// detalle_json (texto) ya existe en pedidos: guarda el JSON con los productos
// del pedido. Formato canónico:
// [{"producto_id":1,"codigo_interno":"...","codigo_oem":"...","nombre":"...",
//   "calidad":"...","precio_unitario":1000,"cantidad":2,"subtotal":2000}]
function parsearDetalleJson(valor) {
  if (valor == null || valor === '') return []
  let datos = valor
  if (typeof valor === 'string') {
    try {
      datos = JSON.parse(valor)
    } catch {
      return []
    }
  }
  if (datos && !Array.isArray(datos) && typeof datos === 'object') {
    datos = datos.items ?? datos.productos ?? datos.detalle ?? datos.lineas ?? null
  }
  return Array.isArray(datos) ? datos : []
}

function normalizarItemPedido(item, indice) {
  if (!item || typeof item !== 'object') return null

  const cantidadRaw = Number(item.cantidad ?? item.qty ?? 1)
  const cantidad = Number.isFinite(cantidadRaw) && cantidadRaw > 0 ? Math.trunc(cantidadRaw) : 1
  const precioRaw = Number(item.precio_unitario ?? item.precio ?? item.price ?? 0)
  const precioUnitario = Number.isFinite(precioRaw) && precioRaw > 0 ? precioRaw : 0
  const subtotalRaw = Number(item.subtotal)
  const subtotal = item.subtotal != null && Number.isFinite(subtotalRaw) ? subtotalRaw : precioUnitario * cantidad

  return {
    id: item.id ?? item.producto_id ?? `item-${indice}`,
    producto_id: item.producto_id ?? null,
    codigo_interno: String(item.codigo_interno ?? item.codigo ?? '').trim(),
    codigo_oem: String(item.codigo_oem ?? item.oem ?? '').trim(),
    nombre: String(item.nombre ?? item.descripcion ?? '').trim() || 'Producto sin nombre',
    calidad: String(item.calidad ?? '').trim(),
    precio_unitario: precioUnitario,
    cantidad,
    subtotal
  }
}

function textoVehiculoPedido(vehiculoId) {
  const vehiculo = state.vehiculos.find(v => String(v.id) === String(vehiculoId))
  if (vehiculo) return `${vehiculo.marca} ${vehiculo.modelo} ${vehiculo.anio}`
  return `Vehículo #${vehiculoId}`
}

function mapearPedido(fila) {
  const usuario = fila.usuarios && !Array.isArray(fila.usuarios) ? fila.usuarios : null
  const items = parsearDetalleJson(fila.detalle_json)
    .map(normalizarItemPedido)
    .filter(Boolean)

  return {
    id: fila.id,
    usuario_id: fila.usuario_id ?? null,
    vehiculo_id: fila.vehiculo_id ?? null,
    estado: fila.estado ?? null,
    total: Number(fila.total ?? 0),
    entrega: fila.entrega ?? null,
    fecha: fila.creado_en ?? null,
    cliente_nombre: String(fila.cliente_nombre ?? '').trim() || String(usuario?.nombre ?? '').trim(),
    cliente_email: String(fila.cliente_email ?? '').trim() || String(usuario?.email ?? '').trim(),
    cliente_telefono: String(fila.cliente_telefono ?? '').trim(),
    direccion_entrega: String(fila.direccion_entrega ?? '').trim(),
    notas: String(fila.notas ?? '').trim(),
    items
  }
}

function setCargandoBotonPedidos(cargando) {
  if (!elPed.btnActualizarPedidos) return
  elPed.btnActualizarPedidos.disabled = cargando
  elPed.btnActualizarPedidos.classList.toggle('is-loading', cargando)
  const texto = elPed.btnActualizarPedidos.querySelector('span')
  if (texto) texto.textContent = cargando ? 'Actualizando...' : 'Actualizar'
}

function notificarPedido(texto, ok = true) {
  if (!elPed.toastsPedidos) return

  const toast = document.createElement('div')
  toast.className = `admin-toast ${ok ? 'ok' : 'error'}`
  toast.setAttribute('role', ok ? 'status' : 'alert')
  toast.innerHTML = `
    <i class="bi ${ok ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'}" aria-hidden="true"></i>
    <span class="admin-toast-texto">${esc(texto)}</span>
    <button type="button" class="admin-toast-cerrar" aria-label="Cerrar notificación"><i class="bi bi-x-lg" aria-hidden="true"></i></button>`

  const cerrar = () => {
    if (!toast.isConnected || toast.classList.contains('is-saliente')) return
    toast.classList.add('is-saliente')
    window.setTimeout(() => toast.remove(), 180)
  }

  toast.querySelector('.admin-toast-cerrar')?.addEventListener('click', cerrar)
  elPed.toastsPedidos.appendChild(toast)

  while (elPed.toastsPedidos.children.length > 3) {
    elPed.toastsPedidos.firstElementChild.remove()
  }

  window.setTimeout(cerrar, ok ? 4200 : 6500)
}

function mostrarErrorCargaPedidos(mensaje) {
  if (!elPed.msgPedidos) return
  elPed.msgPedidos.className = 'alert alert-danger py-2 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2'
  elPed.msgPedidos.innerHTML = `
    <span><i class="bi bi-exclamation-triangle me-2" aria-hidden="true"></i>No se pudieron cargar los pedidos: ${esc(mensaje)}</span>
    <button type="button" class="btn-secondary-clean btn-sm" data-reintentar-pedidos>
      <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Reintentar
    </button>`
}

function ocultarMensajePedidos() {
  if (!elPed.msgPedidos) return
  elPed.msgPedidos.className = 'alert d-none mb-4'
  elPed.msgPedidos.innerHTML = ''
}

async function cargarPedidos({ notificar = false } = {}) {
  if (!adminVerificado || !elPed.cuerpoPedidos || statePedidos.cargando) return false

  statePedidos.cargando = true
  statePedidos.error = null
  setCargandoBotonPedidos(true)
  renderResumenPedidos()
  renderPedidos()

  const consultas = [
    {
      modo: 'completo',
      ejecutar: () => supabase
        .from('pedidos')
        .select(CAMPOS_PEDIDO_COMPLETO)
        .order('creado_en', { ascending: false, nullsFirst: false })
        .order('id', { ascending: false })
    },
    {
      modo: 'base',
      ejecutar: () => supabase
        .from('pedidos')
        .select(`${CAMPOS_PEDIDO_EXTENDIDO}, usuarios(nombre, email)`)
        .order('id', { ascending: false })
    },
    {
      modo: 'minimo',
      ejecutar: () => supabase
        .from('pedidos')
        .select(CAMPOS_PEDIDO_EXTENDIDO)
        .order('id', { ascending: false })
    },
    {
      modo: 'minimo',
      ejecutar: () => supabase
        .from('pedidos')
        .select(CAMPOS_PEDIDO_BASE)
        .order('id', { ascending: false })
    }
  ]

  let resultado = null
  let ultimoError = null

  for (let i = 0; i < consultas.length; i++) {
    const consulta = consultas[i]
    let respuesta
    try {
      respuesta = await consulta.ejecutar()
    } catch (err) {
      ultimoError = err
      break
    }

    if (!respuesta.error) {
      resultado = { modo: consulta.modo, data: respuesta.data || [] }
      break
    }

    ultimoError = respuesta.error
    const quedanConsultas = i < consultas.length - 1
    if (!esErrorDeEsquema(respuesta.error) || !quedanConsultas) break
  }

  statePedidos.cargando = false
  statePedidos.listo = true
  setCargandoBotonPedidos(false)

  if (!resultado) {
    statePedidos.error = ultimoError?.message || 'Error desconocido al consultar Supabase.'
    renderPedidos()
    renderResumenPedidos()
    actualizarBadgePedidos()
    if (statePedidos.pedidos.length > 0) mostrarErrorCargaPedidos(statePedidos.error)
    else ocultarMensajePedidos()
    if (notificar) notificarPedido('No se pudieron actualizar los pedidos.', false)
    return false
  }

  if (statePedidos.pedidos.length && resultado.modo !== 'completo') {
    // Conserva el detalle ya cargado si una actualización puntual no pudo traerlo.
    const porId = new Map(statePedidos.pedidos.map(p => [String(p.id), p]))
    statePedidos.pedidos = resultado.data.map(fila => {
      const nuevo = mapearPedido(fila)
      const previo = porId.get(String(nuevo.id))
      if (!previo) return nuevo
      return {
        ...nuevo,
        fecha: nuevo.fecha ?? previo.fecha,
        cliente_nombre: nuevo.cliente_nombre || previo.cliente_nombre,
        cliente_email: nuevo.cliente_email || previo.cliente_email,
        cliente_telefono: nuevo.cliente_telefono || previo.cliente_telefono,
        direccion_entrega: nuevo.direccion_entrega || previo.direccion_entrega,
        notas: nuevo.notas || previo.notas,
        items: nuevo.items.length ? nuevo.items : previo.items
      }
    })
    statePedidos.modo = statePedidos.modo === 'completo' ? 'completo' : resultado.modo
  } else {
    statePedidos.pedidos = resultado.data.map(mapearPedido)
    statePedidos.modo = resultado.modo
  }

  statePedidos.error = null
  ocultarMensajePedidos()
  renderPedidos()
  renderResumenPedidos()
  actualizarBadgePedidos()
  if (statePedidos.detalleId != null) renderDetallePedido()
  if (notificar) notificarPedido('Pedidos actualizados.', true)
  return true
}

function pedidosQueCoincidenBusqueda() {
  const q = normalizarTexto(statePedidos.filtroTexto).replace(/^#/, '')
  if (!q) return statePedidos.pedidos

  return statePedidos.pedidos.filter(p => {
    const id = String(p.id)
    const idCorto = id.padStart(4, '0')
    const idLargo = id.padStart(6, '0')
    const formasNumero = [id, idCorto, idLargo, `ap-${idCorto}`, `ap-${idLargo}`]
    const coincideNumero = formasNumero.some(f => f.includes(q))
    const coincideCliente = normalizarTexto(p.cliente_nombre).includes(q)
      || normalizarTexto(p.cliente_email).includes(q)
    return coincideNumero || coincideCliente
  })
}

function pedidosFiltrados() {
  const buscados = pedidosQueCoincidenBusqueda()
  if (statePedidos.filtroEstado === 'todos') return buscados
  return buscados.filter(p => (normalizarEstado(p.estado) || 'desconocido') === statePedidos.filtroEstado)
}

function actualizarFiltrosPedidos() {
  if (!elPed.filtrosEstado) return
  const base = pedidosQueCoincidenBusqueda()
  const conteo = contarEstadosPedidos(base)
  const totales = {
    todos: base.length,
    pendiente: conteo.pendiente,
    en_preparacion: conteo.en_preparacion,
    listo_para_retiro: conteo.listo_para_retiro,
    despachado: conteo.despachado
  }

  elPed.filtrosEstado.querySelectorAll('[data-estado-filtro]').forEach(btn => {
    const clave = btn.dataset.estadoFiltro
    const activo = clave === statePedidos.filtroEstado
    btn.classList.toggle('is-active', activo)
    btn.setAttribute('aria-pressed', activo ? 'true' : 'false')
    const contador = btn.querySelector('[data-count-estado]')
    if (contador) contador.textContent = String(totales[clave] ?? 0)
  })
}

function actualizarAvisoEsquemaPedidos() {
  if (!elPed.avisoEsquema) return
  const mostrar = statePedidos.listo && !statePedidos.error && statePedidos.modo && statePedidos.modo !== 'completo'
  elPed.avisoEsquema.hidden = !mostrar
}

function filasEsqueletoPedidos() {
  const columnas = [
    ['58%', '40%'],
    ['74%', '52%'],
    ['64%', '38%'],
    ['88%', '72%', '54%'],
    ['52%'],
    ['68%', '46%'],
    ['64%'],
    ['80%']
  ]
  return Array.from({ length: 4 }, () => `
    <tr aria-hidden="true">
      ${columnas.map(lineas => `<td>${lineas.map(ancho => `<span class="skeleton-line" style="width:${ancho}"></span>`).join('')}</td>`).join('')}
    </tr>`).join('')
}

function productosPedidoHtml(pedido) {
  if (!pedido.items.length) {
    return '<span class="hint">Sin detalle de productos</span>'
  }

  const visibles = pedido.items.slice(0, 3)
  const restantes = pedido.items.length - visibles.length

  return `
    <ul class="productos-lista">
      ${visibles.map(item => `
        <li class="producto-item">
          <span class="producto-cant mono">${esc(item.cantidad)}×</span>
          <span class="producto-nombre">${esc(item.nombre)}</span>
          ${item.subtotal > 0 ? `<span class="producto-sub mono">${dinero(item.subtotal)}</span>` : ''}
        </li>`).join('')}
    </ul>
    ${restantes > 0 ? `<button type="button" class="btn-txt productos-mas" data-ver-pedido="${esc(pedido.id)}" aria-label="Ver detalle del pedido ${esc(numeroPedido(pedido.id))} (+${restantes} ${restantes === 1 ? 'producto' : 'productos'} más)">+${restantes} ${restantes === 1 ? 'producto' : 'productos'} más</button>` : ''}`
}

function opcionesEstadoHtml(estadoNorm, estadoOriginal) {
  return [
    estadoNorm ? '' : `<option value="" selected disabled>${esc(estadoOriginal ? String(estadoOriginal) : 'Sin estado')}</option>`,
    ...ESTADOS_PEDIDO.map(e => `<option value="${e.valor}" ${e.valor === estadoNorm ? 'selected' : ''}>${esc(e.etiqueta)}</option>`)
  ].join('')
}

function filaPedidoHtml(pedido) {
  const estadoNorm = normalizarEstado(pedido.estado)
  const entrega = normalizarEntrega(pedido.entrega)
  const fecha = partesFecha(pedido.fecha)
  const fechaHtml = fecha
    ? `<span class="fecha-dia">${esc(fecha.dia)}</span><span class="fecha-hora">${esc(fecha.hora)}</span>`
    : '<span class="hint">Sin fecha</span>'
  const direccionHtml = entrega.tipo === 'despacho' && pedido.direccion_entrega
    ? `<div class="hint entrega-dir">${esc(pedido.direccion_entrega)}</div>`
    : ''

  return `
    <tr data-pedido="${esc(pedido.id)}">
      <td>
        <div class="d-flex flex-column align-items-start gap-1">
          <span class="pedido-num mono" title="Identificador del pedido: ${esc(pedido.id)}">${esc(numeroPedido(pedido.id))}</span>
          <button type="button" class="btn-txt btn-ver-detalle" data-ver-pedido="${esc(pedido.id)}" aria-label="Ver detalle del pedido ${esc(numeroPedido(pedido.id))}">Ver detalle</button>
        </div>
      </td>
      <td>
        <div class="cliente-nombre">${esc(pedido.cliente_nombre || 'Cliente no registrado')}</div>
        ${pedido.cliente_email ? `<div class="cliente-email">${esc(pedido.cliente_email)}</div>` : ''}
      </td>
      <td class="fecha-cell">${fechaHtml}</td>
      <td>${productosPedidoHtml(pedido)}</td>
      <td class="text-end total-cell mono">${dinero(pedido.total)}</td>
      <td class="entrega-cell">
        <span class="entrega-tag"><i class="bi ${entrega.icono}" aria-hidden="true"></i>${esc(entrega.etiqueta)}</span>
        ${direccionHtml}
      </td>
      <td>
        <span class="estado-badge ${claseEstado(pedido.estado)}"><span class="dot" aria-hidden="true"></span>${esc(etiquetaEstado(pedido.estado))}</span>
      </td>
      <td>
        <div class="estado-control">
          <select class="form-select form-select-sm estado-select" data-estado-select data-pedido-id="${esc(pedido.id)}" aria-label="Cambiar estado del pedido ${esc(numeroPedido(pedido.id))}">
            ${opcionesEstadoHtml(estadoNorm, pedido.estado)}
          </select>
          <span class="spinner-border spinner-border-sm estado-spinner" role="status" aria-hidden="true"></span>
        </div>
      </td>
    </tr>`
}

function renderPedidos() {
  if (!elPed.cuerpoPedidos) return

  actualizarFiltrosPedidos()
  actualizarAvisoEsquemaPedidos()

  const lista = pedidosFiltrados()
  const hayFiltros = Boolean(statePedidos.filtroTexto.trim()) || statePedidos.filtroEstado !== 'todos'

  if (elPed.contadorPedidos) {
    elPed.contadorPedidos.textContent = hayFiltros
      ? `${lista.length}/${statePedidos.pedidos.length}`
      : String(lista.length)
  }

  if (statePedidos.cargando && statePedidos.pedidos.length === 0) {
    elPed.cuerpoPedidos.setAttribute('aria-busy', 'true')
    elPed.cuerpoPedidos.innerHTML = filasEsqueletoPedidos()
    return
  }

  elPed.cuerpoPedidos.removeAttribute('aria-busy')

  if (statePedidos.error && statePedidos.pedidos.length === 0) {
    elPed.cuerpoPedidos.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="pedidos-vacio" role="alert">
            <span class="pedidos-vacio-icon"><i class="bi bi-cloud-slash" aria-hidden="true"></i></span>
            <h3>No se pudieron cargar los pedidos</h3>
            <p>${esc(statePedidos.error)}. Revisa tu conexión y las políticas RLS de Supabase.</p>
            <button type="button" class="btn-secondary-clean btn-sm" data-reintentar-pedidos>
              <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Reintentar
            </button>
          </div>
        </td>
      </tr>`
    return
  }

  if (statePedidos.pedidos.length === 0) {
    elPed.cuerpoPedidos.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="pedidos-vacio">
            <span class="pedidos-vacio-icon"><i class="bi bi-receipt" aria-hidden="true"></i></span>
            <h3>Aún no hay pedidos registrados</h3>
            <p>Cuando los clientes finalicen una compra, sus pedidos aparecerán aquí para que puedas revisarlos y actualizar su estado.</p>
          </div>
        </td>
      </tr>`
    return
  }

  if (lista.length === 0) {
    elPed.cuerpoPedidos.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="pedidos-vacio">
            <span class="pedidos-vacio-icon"><i class="bi bi-search" aria-hidden="true"></i></span>
            <h3>Sin resultados</h3>
            <p>Ningún pedido coincide con el número, cliente o estado seleccionado.</p>
            <button type="button" class="btn-secondary-clean btn-sm" data-limpiar-filtros>Limpiar filtros</button>
          </div>
        </td>
      </tr>`
    return
  }

  elPed.cuerpoPedidos.innerHTML = lista.map(filaPedidoHtml).join('')
}

function renderResumenPedidos() {
  if (!elPed.resumenPedidos) return

  if (!statePedidos.listo || (statePedidos.cargando && statePedidos.pedidos.length === 0)) {
    elPed.resumenPedidos.textContent = 'Cargando pedidos...'
    return
  }

  if (statePedidos.error && statePedidos.pedidos.length === 0) {
    elPed.resumenPedidos.textContent = 'No se pudieron cargar los pedidos'
    return
  }

  const total = statePedidos.pedidos.length
  if (!total) {
    elPed.resumenPedidos.textContent = 'Sin pedidos registrados'
    return
  }

  const conteo = contarEstadosPedidos(statePedidos.pedidos)
  elPed.resumenPedidos.textContent = [
    plural(total, 'pedido', 'pedidos'),
    plural(conteo.pendiente, 'pendiente', 'pendientes'),
    `${conteo.en_preparacion} en preparación`,
    `${conteo.listo_para_retiro} ${conteo.listo_para_retiro === 1 ? 'listo' : 'listos'} para retiro`,
    plural(conteo.despachado, 'despachado', 'despachados')
  ].join(' · ')
}

function actualizarBadgePedidos() {
  if (!elPed.badgePedidos) return
  const mostrar = statePedidos.listo && (statePedidos.pedidos.length > 0 || !statePedidos.error)
  elPed.badgePedidos.classList.toggle('d-none', !mostrar)
  if (mostrar) elPed.badgePedidos.textContent = String(statePedidos.pedidos.length)
}

function renderDetallePedido() {
  const pedido = statePedidos.pedidos.find(p => String(p.id) === String(statePedidos.detalleId))
  if (!pedido || !elPed.detallePedidoBody) return

  if (elPed.tituloDetallePedido) {
    elPed.tituloDetallePedido.textContent = `Detalle del pedido ${numeroPedido(pedido.id)}`
  }

  const estadoNorm = normalizarEstado(pedido.estado)
  const entrega = normalizarEntrega(pedido.entrega)
  const fecha = partesFecha(pedido.fecha)
  const fechaTexto = fecha ? `${fecha.dia}, ${fecha.hora}` : 'Sin fecha registrada'

  const itemsHtml = pedido.items.length
    ? `
      <div class="detalle-items-wrap">
        <div class="table-responsive">
          <table class="detalle-items">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col" class="col-cant">Cant.</th>
                <th scope="col" class="col-precio">Precio unit.</th>
                <th scope="col" class="col-precio">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${pedido.items.map(item => {
                const meta = [
                  item.codigo_interno ? `Cód. ${item.codigo_interno}` : '',
                  item.codigo_oem ? `OEM ${item.codigo_oem}` : '',
                  item.calidad || ''
                ].filter(Boolean).join(' · ')
                return `
                  <tr>
                    <td>
                      <div class="detalle-item-nombre">${esc(item.nombre)}</div>
                      ${meta ? `<div class="detalle-item-meta">${esc(meta)}</div>` : ''}
                    </td>
                    <td class="col-cant mono">${esc(item.cantidad)}</td>
                    <td class="col-precio mono">${dinero(item.precio_unitario)}</td>
                    <td class="col-precio mono">${dinero(item.subtotal)}</td>
                  </tr>`
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`
    : '<div class="detalle-items-wrap"><div class="detalle-vacio-items">Este pedido no tiene productos detallados registrados.</div></div>'

  elPed.detallePedidoBody.innerHTML = `
    <div class="detalle-grid">
      <div class="detalle-campo">
        <div class="detalle-campo-label">Cliente</div>
        <div class="detalle-campo-valor">
          ${esc(pedido.cliente_nombre || 'Cliente no registrado')}
          ${pedido.cliente_email ? `<span class="hint">${esc(pedido.cliente_email)}</span>` : ''}
          ${pedido.cliente_telefono ? `<span class="hint mono">${esc(pedido.cliente_telefono)}</span>` : ''}
        </div>
      </div>
      <div class="detalle-campo">
        <div class="detalle-campo-label">Fecha</div>
        <div class="detalle-campo-valor">${esc(fechaTexto)}</div>
      </div>
      ${pedido.vehiculo_id != null ? `
      <div class="detalle-campo">
        <div class="detalle-campo-label">Vehículo</div>
        <div class="detalle-campo-valor">
          <i class="bi bi-car-front me-1" aria-hidden="true"></i>${esc(textoVehiculoPedido(pedido.vehiculo_id))}
        </div>
      </div>` : ''}
      <div class="detalle-campo">
        <div class="detalle-campo-label">Entrega</div>
        <div class="detalle-campo-valor">
          <span class="entrega-tag"><i class="bi ${entrega.icono}" aria-hidden="true"></i>${esc(entrega.etiqueta)}</span>
          ${entrega.tipo === 'despacho' ? `<span class="hint">${esc(pedido.direccion_entrega || 'Sin dirección registrada')}</span>` : ''}
        </div>
      </div>
      <div class="detalle-campo">
        <div class="detalle-campo-label">Estado actual</div>
        <div class="detalle-campo-valor">
          <span class="estado-badge ${claseEstado(pedido.estado)}"><span class="dot" aria-hidden="true"></span>${esc(etiquetaEstado(pedido.estado))}</span>
        </div>
      </div>
    </div>
    ${itemsHtml}
    <div class="detalle-total">
      <span class="detalle-total-label">Total del pedido</span>
      <span class="detalle-total-valor mono">${dinero(pedido.total)}</span>
    </div>
    ${pedido.notas ? `<div class="detalle-notas"><span class="detalle-notas-label">Notas del pedido</span>${esc(pedido.notas)}</div>` : ''}`

  if (elPed.detalleEstadoSelect) {
    elPed.detalleEstadoSelect.dataset.pedidoId = String(pedido.id)
    elPed.detalleEstadoSelect.innerHTML = opcionesEstadoHtml(estadoNorm, pedido.estado)
    elPed.detalleEstadoSelect.disabled = false
    elPed.detalleEstadoSelect.closest('.estado-control')?.classList.remove('is-saving')
  }
}

function abrirDetallePedido(idPedido) {
  const pedido = statePedidos.pedidos.find(p => String(p.id) === String(idPedido))
  if (!pedido) return
  statePedidos.detalleId = pedido.id
  renderDetallePedido()
  modalDetalle?.show()
}

async function cambiarEstadoPedido(idPedido, nuevoEstado, selectEl) {
  const pedido = statePedidos.pedidos.find(p => String(p.id) === String(idPedido))
  if (!pedido) return

  const estadoAnterior = normalizarEstado(pedido.estado)
  if (nuevoEstado === estadoAnterior) return
  if (!ESTADOS_PEDIDO.some(e => e.valor === nuevoEstado)) return

  const control = selectEl?.closest('.estado-control')
  if (selectEl) selectEl.disabled = true
  control?.classList.add('is-saving')

  let respuesta
  try {
    respuesta = await supabase
      .from('pedidos')
      .update({ estado: nuevoEstado })
      .eq('id', pedido.id)
      .select('id, estado')
  } catch (err) {
    respuesta = { data: null, error: err }
  }

  const { data, error } = respuesta || {}

  if (error) {
    if (selectEl) {
      selectEl.disabled = false
      selectEl.value = estadoAnterior || ''
    }
    control?.classList.remove('is-saving')
    notificarPedido(`No se pudo actualizar el pedido ${numeroPedido(pedido.id)}: ${error.message}`, false)
    return
  }

  const filaActualizada = Array.isArray(data) ? data[0] : data
  if (!filaActualizada) {
    if (selectEl) {
      selectEl.disabled = false
      selectEl.value = estadoAnterior || ''
    }
    control?.classList.remove('is-saving')
    notificarPedido(`Supabase no actualizó el pedido ${numeroPedido(pedido.id)}. Revisa los permisos RLS de la tabla pedidos.`, false)
    return
  }

  pedido.estado = filaActualizada.estado ?? nuevoEstado
  renderPedidos()
  renderResumenPedidos()
  actualizarBadgePedidos()
  if (statePedidos.detalleId != null && String(statePedidos.detalleId) === String(pedido.id)) {
    renderDetallePedido()
  }
  notificarPedido(`Pedido ${numeroPedido(pedido.id)} actualizado a "${etiquetaEstado(pedido.estado)}".`, true)
}

function limpiarFiltrosPedidos() {
  statePedidos.filtroTexto = ''
  statePedidos.filtroEstado = 'todos'
  if (elPed.buscarPedido) elPed.buscarPedido.value = ''
  renderPedidos()
}

function activarVista(nombreVista, { actualizarHash = true } = {}) {
  const esPedidos = nombreVista === 'pedidos'
  statePedidos.vistaActiva = esPedidos ? 'pedidos' : 'inventario'

  if (elPed.vistaInventario) elPed.vistaInventario.hidden = esPedidos
  if (elPed.vistaPedidos) elPed.vistaPedidos.hidden = !esPedidos

  ;[elPed.tabInventario, elPed.tabPedidos].forEach(tab => {
    if (!tab) return
    const activo = tab === (esPedidos ? elPed.tabPedidos : elPed.tabInventario)
    tab.classList.toggle('is-active', activo)
    tab.setAttribute('aria-selected', activo ? 'true' : 'false')
    tab.tabIndex = activo ? 0 : -1
  })

  if (elPed.crumbActual) elPed.crumbActual.textContent = esPedidos ? 'Gestión de pedidos' : 'Inventario'
  document.title = esPedidos ? 'AutoParts · Gestión de pedidos' : 'AutoParts · Inventario'

  if (esPedidos && !statePedidos.listo && !statePedidos.cargando) {
    cargarPedidos()
  }

  if (actualizarHash) {
    const hash = esPedidos ? '#pedidos' : '#inventario'
    if (window.location.hash !== hash) {
      try {
        window.history.replaceState(null, '', hash)
      } catch {
        window.location.hash = hash
      }
    }
  }
}

elPed.buscarPedido?.addEventListener('input', (e) => {
  statePedidos.filtroTexto = e.target.value
  renderPedidos()
})

elPed.filtrosEstado?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-estado-filtro]')
  if (!btn) return
  statePedidos.filtroEstado = btn.dataset.estadoFiltro
  renderPedidos()
})

elPed.cuerpoPedidos?.addEventListener('click', (e) => {
  const verDetalle = e.target.closest('[data-ver-pedido]')
  if (verDetalle) {
    abrirDetallePedido(verDetalle.dataset.verPedido)
    return
  }
  if (e.target.closest('[data-reintentar-pedidos]')) {
    cargarPedidos()
    return
  }
  if (e.target.closest('[data-limpiar-filtros]')) {
    limpiarFiltrosPedidos()
  }
})

elPed.cuerpoPedidos?.addEventListener('change', (e) => {
  const select = e.target.closest('[data-estado-select]')
  if (!select) return
  cambiarEstadoPedido(select.dataset.pedidoId, select.value, select)
})

elPed.msgPedidos?.addEventListener('click', (e) => {
  if (e.target.closest('[data-reintentar-pedidos]')) cargarPedidos()
})

elPed.btnActualizarPedidos?.addEventListener('click', () => {
  cargarPedidos({ notificar: true })
})

elPed.detalleEstadoSelect?.addEventListener('change', (e) => {
  const select = e.currentTarget
  cambiarEstadoPedido(select.dataset.pedidoId, select.value, select)
})

elPed.modalDetallePedido?.addEventListener('hidden.bs.modal', () => {
  statePedidos.detalleId = null
})

;[elPed.tabInventario, elPed.tabPedidos].forEach((tab, indice, tabs) => {
  if (!tab) return
  tab.addEventListener('click', () => activarVista(tab.dataset.vista || 'inventario'))
  tab.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    let siguiente = indice
    if (e.key === 'ArrowRight') siguiente = (indice + 1) % tabs.length
    if (e.key === 'ArrowLeft') siguiente = (indice - 1 + tabs.length) % tabs.length
    if (e.key === 'Home') siguiente = 0
    if (e.key === 'End') siguiente = tabs.length - 1
    const destino = tabs[siguiente]
    activarVista(destino.dataset.vista || 'inventario')
    destino.focus()
  })
})

window.addEventListener('hashchange', () => {
  const vista = window.location.hash === '#pedidos' ? 'pedidos' : 'inventario'
  if (vista !== statePedidos.vistaActiva) activarVista(vista, { actualizarHash: false })
})

function inicializarPedidos() {
  const vistaInicial = window.location.hash === '#pedidos' ? 'pedidos' : 'inventario'
  activarVista(vistaInicial, { actualizarHash: false })
  cargarPedidos()
}

verificarAdmin().then((ok) => {
  if (!ok) return
  adminVerificado = true
  document.querySelector('main').hidden = false
  cargarTodo()
  inicializarPedidos()
})