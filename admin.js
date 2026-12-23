import { supabase } from './conexion.js'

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

cargarTodo()