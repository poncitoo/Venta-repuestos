/* =========================================================
   AutoParts · Comprobante de compra en PDF
   Generador local sin dependencias externas. Construye un
   PDF 1.4 (A4) con fuentes estándar Helvetica / Helvetica-Bold
   y codificación WinAnsi para mantener los acentos del español.
   ========================================================= */

const ANCHO_PAGINA = 595.28
const ALTO_PAGINA = 841.89
const MARGEN = 48
const ANCHO_CONTENIDO = ANCHO_PAGINA - MARGEN * 2
const LIMITE_INFERIOR = 780
const PAD_CAJA = 12
const BASE_CONTENIDO_CAJA = 34

const COLOR = {
  texto: [15, 23, 42],
  suave: [71, 85, 105],
  tenue: [100, 116, 139],
  primario: [3, 105, 161],
  borde: [226, 232, 240],
  bordeFuerte: [203, 213, 225],
  fondo: [248, 250, 252],
  fondoTabla: [238, 244, 250],
}

/* ---------- Codificación WinAnsi y métricas Helvetica ---------- */

const CARACTERES_WINANSI = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87,
  'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e,
  '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97,
  '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f,
}

// Anchos AFM (milésimas de em) para los caracteres ASCII 32..126.
const ANCHOS_HELVETICA = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
]

const ANCHOS_HELVETICA_BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
]

const ANCHOS_ESPECIALES = {
  '•': 350, '–': 556, '—': 1000, '“': 333, '”': 333, '‘': 222, '’': 222,
  '…': 1000, '¿': 611, '¡': 333, '°': 400, '€': 556, '©': 737, '®': 737,
  '×': 584, '·': 278,
}

function normalizarEspacios(texto) {
  return String(texto ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function aWinAnsi(texto) {
  const limpio = normalizarEspacios(texto)
  let salida = ''
  for (const caracter of limpio) {
    const codigo = caracter.codePointAt(0)
    if (CARACTERES_WINANSI[caracter] !== undefined) {
      salida += String.fromCharCode(CARACTERES_WINANSI[caracter])
    } else if (codigo <= 0xff) {
      salida += String.fromCharCode(codigo)
    } else {
      salida += '?'
    }
  }
  return salida
}

function cadenaPdf(texto) {
  return aWinAnsi(texto).replace(/([\\()])/g, '\\$1')
}

function anchoCaracter(caracter, negrita) {
  const codigo = caracter.codePointAt(0)
  const tabla = negrita ? ANCHOS_HELVETICA_BOLD : ANCHOS_HELVETICA
  if (codigo >= 32 && codigo <= 126) return tabla[codigo - 32]
  if (ANCHOS_ESPECIALES[caracter] !== undefined) return ANCHOS_ESPECIALES[caracter]
  if (caracter === '\u00a0') return 278

  const base = caracter.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (base.length === 1) {
    const codigoBase = base.codePointAt(0)
    if (codigoBase >= 32 && codigoBase <= 126) return tabla[codigoBase - 32]
  }
  return 556
}

function anchoTexto(texto, tamano, negrita = false) {
  let total = 0
  for (const caracter of String(texto ?? '')) total += anchoCaracter(caracter, negrita)
  return (total / 1000) * tamano
}

function envolverTexto(texto, anchoMaximo, tamano, negrita = false) {
  const limpio = normalizarEspacios(texto)
  if (!limpio) return ['']
  if (anchoMaximo <= 0) return [limpio]

  const lineas = []
  let actual = ''

  const agregarPalabra = (palabra) => {
    const candidato = actual ? `${actual} ${palabra}` : palabra
    if (anchoTexto(candidato, tamano, negrita) <= anchoMaximo) {
      actual = candidato
      return
    }
    if (actual) {
      lineas.push(actual)
      actual = ''
    }
    if (anchoTexto(palabra, tamano, negrita) <= anchoMaximo) {
      actual = palabra
      return
    }
    let trozo = ''
    for (const letra of palabra) {
      if (trozo && anchoTexto(trozo + letra, tamano, negrita) > anchoMaximo) {
        lineas.push(trozo)
        trozo = letra
      } else {
        trozo += letra
      }
    }
    actual = trozo
  }

  limpio.split(' ').forEach(agregarPalabra)
  if (actual) lineas.push(actual)
  return lineas.length ? lineas : ['']
}

/* ---------- Documento PDF ---------- */

class DocumentoPdf {
  constructor() {
    this.paginas = []
    this.indice = -1
    this.agregarPagina()
  }

  agregarPagina() {
    this.paginas.push([])
    this.indice = this.paginas.length - 1
  }

  usarPagina(indice) {
    this.indice = indice
  }

  get operaciones() {
    return this.paginas[this.indice]
  }

  _y(desdeArriba) {
    return ALTO_PAGINA - desdeArriba
  }

  _color(valor, trazo = false) {
    const [r, g, b] = valor
    return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)} ${trazo ? 'RG' : 'rg'}`
  }

  rectangulo(x, y, ancho, alto, { relleno = null, borde = null, grosor = 0.75 } = {}) {
    const yPdf = this._y(y + alto)
    const operaciones = ['q']
    if (relleno) operaciones.push(this._color(relleno))
    if (borde) operaciones.push(this._color(borde, true), `${grosor} w`)
    operaciones.push(`${x.toFixed(2)} ${yPdf.toFixed(2)} ${ancho.toFixed(2)} ${alto.toFixed(2)} re`)
    if (relleno && borde) operaciones.push('B')
    else if (relleno) operaciones.push('f')
    else if (borde) operaciones.push('S')
    operaciones.push('Q')
    this.operaciones.push(operaciones.join(' '))
  }

  linea(x1, y1, x2, y2, { color = COLOR.borde, grosor = 0.75 } = {}) {
    this.operaciones.push(
      `q ${this._color(color, true)} ${grosor} w ${x1.toFixed(2)} ${this._y(y1).toFixed(2)} m ${x2.toFixed(2)} ${this._y(y2).toFixed(2)} l S Q`,
    )
  }

  texto(texto, x, y, { tamano = 10, negrita = false, color = COLOR.texto, alinear = 'left' } = {}) {
    const contenido = normalizarEspacios(texto)
    if (!contenido) return
    let xFinal = x
    if (alinear !== 'left') {
      const ancho = anchoTexto(contenido, tamano, negrita)
      if (alinear === 'right') xFinal = x - ancho
      else if (alinear === 'center') xFinal = x - ancho / 2
    }
    const fuente = negrita ? '/F2' : '/F1'
    this.operaciones.push(
      `BT ${this._color(color)} ${fuente} ${tamano} Tf 1 0 0 1 ${xFinal.toFixed(2)} ${this._y(y).toFixed(2)} Tm (${cadenaPdf(contenido)}) Tj ET`,
    )
  }

  construir(titulo = 'Comprobante de compra') {
    const totalPaginas = this.paginas.length
    const objetos = []

    objetos.push('<< /Type /Catalog /Pages 2 0 R >>')
    objetos.push('')
    objetos.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
    objetos.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
    objetos.push(`<< /Title (${cadenaPdf(titulo)}) /Author (AutoParts) /Creator (AutoParts) /Producer (AutoParts) /CreationDate (${fechaPdf(new Date())}) >>`)

    this.paginas.forEach((operaciones, indice) => {
      const numeroPagina = 6 + indice * 2
      const numeroContenido = numeroPagina + 1
      objetos.push(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO_PAGINA} ${ALTO_PAGINA}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${numeroContenido} 0 R >>`,
      )
      const flujo = operaciones.join('\n')
      objetos.push(`<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`)
    })

    const kids = this.paginas.map((_, indice) => `${6 + indice * 2} 0 R`).join(' ')
    objetos[1] = `<< /Type /Pages /Kids [${kids}] /Count ${totalPaginas} >>`

    let documento = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'
    const offsets = []
    for (let indice = 0; indice < objetos.length; indice++) {
      offsets.push(documento.length)
      documento += `${indice + 1} 0 obj\n${objetos[indice]}\nendobj\n`
    }

    const inicioXref = documento.length
    const totalObjetos = objetos.length + 1
    documento += `xref\n0 ${totalObjetos}\n0000000000 65535 f \n`
    offsets.forEach((offset) => {
      documento += `${String(offset).padStart(10, '0')} 00000 n \n`
    })
    documento += `trailer\n<< /Size ${totalObjetos} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`

    const bytes = new Uint8Array(documento.length)
    for (let indice = 0; indice < documento.length; indice++) {
      bytes[indice] = documento.charCodeAt(indice) & 0xff
    }
    return bytes
  }
}

/* ---------- Formato de datos ---------- */

const formateadorDinero = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

const formateadorFecha = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})

const formateadorHora = new Intl.DateTimeFormat('es-CL', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function formatearDinero(valor) {
  return formateadorDinero.format(Math.round(Number(valor) || 0))
}

function formatearFechaCompra(fecha) {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) return 'Sin fecha registrada'
  return `${formateadorFecha.format(fecha)}, ${formateadorHora.format(fecha)}`
}

function fechaPdf(fecha) {
  const dos = (valor) => String(valor).padStart(2, '0')
  return `D:${fecha.getUTCFullYear()}${dos(fecha.getUTCMonth() + 1)}${dos(fecha.getUTCDate())}${dos(fecha.getUTCHours())}${dos(fecha.getUTCMinutes())}${dos(fecha.getUTCSeconds())}Z`
}

function numeroSeguro(valor, respaldo = 0) {
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero : respaldo
}

function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/* ---------- Comprobante ---------- */

export function nombreArchivoComprobante(numero) {
  const limpio = normalizar(numero)
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `comprobante-${limpio || 'pedido'}.pdf`
}

function distribuirLineasCaja(lineas, anchoTexto) {
  const salida = []
  let cursor = BASE_CONTENIDO_CAJA
  let ultimoInterlineado = 0

  lineas.forEach((linea, indice) => {
    if (indice > 0) cursor += linea.espacioAntes ?? 2
    const partes = envolverTexto(linea.texto, anchoTexto, linea.tamano, linea.negrita)
    partes.forEach((texto) => {
      salida.push({
        texto,
        dy: cursor,
        tamano: linea.tamano,
        negrita: linea.negrita,
        color: linea.color,
      })
      ultimoInterlineado = linea.interlineado
      cursor += linea.interlineado
    })
  })

  const alto = Math.ceil(cursor - ultimoInterlineado + 11)
  return { salida, alto }
}

function dibujarCajaInfo(doc, { x, y, ancho, alto, titulo, lineas }) {
  doc.rectangulo(x, y, ancho, alto, { relleno: COLOR.fondo, borde: COLOR.borde, grosor: 0.75 })
  doc.texto(titulo, x + PAD_CAJA, y + 18, { tamano: 7.4, negrita: true, color: COLOR.primario })
  lineas.salida.forEach((linea) => {
    doc.texto(linea.texto, x + PAD_CAJA, y + linea.dy, {
      tamano: linea.tamano,
      negrita: linea.negrita,
      color: linea.color,
    })
  })
}

function normalizarItems(itemsEntrada) {
  return (Array.isArray(itemsEntrada) ? itemsEntrada : [])
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const cantidad = Math.max(1, Math.floor(numeroSeguro(item.cantidad, 1)))
      const precioUnitario = Math.max(
        0,
        numeroSeguro(item.precio_unitario ?? item.precio_publico ?? item.precio, 0),
      )
      const subtotal = Math.max(0, numeroSeguro(item.subtotal, precioUnitario * cantidad))
      return {
        nombre: String(item.nombre || 'Repuesto').trim(),
        codigo_oem: String(item.codigo_oem || '').trim(),
        codigo_interno: String(item.codigo_interno || '').trim(),
        calidad: String(item.calidad || '').trim(),
        cantidad,
        precioUnitario,
        subtotal,
      }
    })
}

function obtenerEntrega(pedido) {
  const entregaEntrada = pedido?.entrega
  const metodoBruto = pedido?.metodoEntrega
    || (entregaEntrada && typeof entregaEntrada === 'object' ? entregaEntrada.metodo : entregaEntrada)
    || ''
  const metodo = normalizar(metodoBruto).includes('retir') ? 'retiro' : 'despacho'
  const direccion = String(
    (entregaEntrada && typeof entregaEntrada === 'object' ? entregaEntrada.direccion : '')
    || pedido?.direccionEntrega
    || pedido?.direccion_entrega
    || '',
  ).trim()

  return {
    metodo,
    etiqueta: metodo === 'retiro' ? 'Retiro presencial en tienda' : 'Envío a domicilio',
    etiquetaDireccion: metodo === 'retiro' ? 'Dirección del local' : 'Dirección de entrega',
    direccion: direccion || 'Sin dirección registrada',
  }
}

export function generarComprobantePdf(pedido = {}) {
  const numero = String(pedido?.numero || 'Sin número').trim()
  const fecha = pedido?.fecha ? new Date(pedido.fecha) : new Date()
  const fechaValida = !Number.isNaN(fecha.getTime())
  const fechaTexto = formatearFechaCompra(fechaValida ? fecha : new Date())

  const cliente = pedido?.cliente && typeof pedido.cliente === 'object' ? pedido.cliente : {}
  const nombreCliente = String(cliente.nombre || pedido?.cliente_nombre || 'Cliente').trim()
  const emailCliente = String(cliente.email || pedido?.email || pedido?.cliente_email || '').trim()
  const entrega = obtenerEntrega(pedido)

  const items = normalizarItems(pedido?.items)
  const totalItems = items.reduce((suma, item) => suma + item.subtotal, 0)
  const ivaCalculado = Math.round(totalItems - totalItems / 1.19)
  const subtotal = Math.max(0, numeroSeguro(pedido?.subtotal ?? pedido?.neto, totalItems - ivaCalculado))
  const iva = Math.max(0, numeroSeguro(pedido?.iva, ivaCalculado))
  const costoEnvio = Math.max(0, numeroSeguro(pedido?.costoEnvio ?? pedido?.costo_envio, 0))
  const total = Math.max(0, numeroSeguro(pedido?.total, subtotal + iva + costoEnvio))

  const marca = String(pedido?.marca || pedido?.pago?.marca || '').trim()
  const ultimos4 = String(pedido?.ultimos4 || pedido?.pago?.ultimos4 || '').trim()
  const pagoTexto = marca && ultimos4
    ? `${marca} •••• ${ultimos4}`
    : ultimos4
      ? `Tarjeta •••• ${ultimos4}`
      : 'Pago simulado'

  const doc = new DocumentoPdf()

  /* Encabezado */
  doc.rectangulo(0, 0, ANCHO_PAGINA, 6, { relleno: COLOR.primario })
  doc.texto('AutoParts.', MARGEN, 54, { tamano: 22, negrita: true, color: COLOR.texto })
  doc.texto('REPUESTOS AUTOMOTRICES', MARGEN, 68, { tamano: 7.4, negrita: true, color: COLOR.tenue })
  doc.texto('COMPROBANTE DE COMPRA', ANCHO_PAGINA - MARGEN, 43, {
    tamano: 11, negrita: true, color: COLOR.primario, alinear: 'right',
  })
  doc.texto(`N° ${numero}`, ANCHO_PAGINA - MARGEN, 58, {
    tamano: 10, negrita: true, color: COLOR.texto, alinear: 'right',
  })
  doc.texto(`Fecha de compra: ${fechaTexto}`, ANCHO_PAGINA - MARGEN, 72, {
    tamano: 8.4, color: COLOR.suave, alinear: 'right',
  })
  doc.linea(MARGEN, 88, ANCHO_PAGINA - MARGEN, 88, { color: COLOR.borde, grosor: 1 })

  /* Datos del cliente y método de entrega */
  const separacionCajas = 14
  const anchoCaja = (ANCHO_CONTENIDO - separacionCajas) / 2
  const cajaCliente = distribuirLineasCaja([
    { texto: nombreCliente, tamano: 10, negrita: true, color: COLOR.texto, interlineado: 13 },
    { texto: emailCliente || 'Sin correo registrado', tamano: 8.4, color: COLOR.suave, interlineado: 11.5, espacioAntes: 3 },
  ], anchoCaja - PAD_CAJA * 2)
  const cajaEntrega = distribuirLineasCaja([
    { texto: entrega.etiqueta, tamano: 10, negrita: true, color: COLOR.texto, interlineado: 13 },
    { texto: entrega.etiquetaDireccion.toUpperCase(), tamano: 7, negrita: true, color: COLOR.tenue, interlineado: 10, espacioAntes: 4 },
    { texto: entrega.direccion, tamano: 8.4, color: COLOR.suave, interlineado: 11.5, espacioAntes: 1 },
  ], anchoCaja - PAD_CAJA * 2)

  const yCajas = 102
  const altoCajas = Math.max(cajaCliente.alto, cajaEntrega.alto)
  dibujarCajaInfo(doc, {
    x: MARGEN, y: yCajas, ancho: anchoCaja, alto: altoCajas, titulo: 'DATOS DEL CLIENTE', lineas: cajaCliente,
  })
  dibujarCajaInfo(doc, {
    x: MARGEN + anchoCaja + separacionCajas, y: yCajas, ancho: anchoCaja, alto: altoCajas,
    titulo: 'MÉTODO DE ENTREGA', lineas: cajaEntrega,
  })

  /* Tabla de productos */
  const COL = {
    productoX: MARGEN + 12,
    productoAncho: 232,
    cantidadDer: 360,
    precioDer: 452,
    subtotalDer: ANCHO_PAGINA - MARGEN - 12,
  }
  const ALTO_ENCABEZADO_TABLA = 22

  const dibujarEncabezadoTabla = (y) => {
    doc.rectangulo(MARGEN, y, ANCHO_CONTENIDO, ALTO_ENCABEZADO_TABLA, { relleno: COLOR.fondoTabla })
    const base = y + 14.5
    doc.texto('Producto', COL.productoX, base, { tamano: 8, negrita: true, color: COLOR.suave })
    doc.texto('Cant.', COL.cantidadDer, base, { tamano: 8, negrita: true, color: COLOR.suave, alinear: 'right' })
    doc.texto('Precio unit.', COL.precioDer, base, { tamano: 8, negrita: true, color: COLOR.suave, alinear: 'right' })
    doc.texto('Subtotal', COL.subtotalDer, base, { tamano: 8, negrita: true, color: COLOR.suave, alinear: 'right' })
    doc.linea(MARGEN, y + ALTO_ENCABEZADO_TABLA, ANCHO_PAGINA - MARGEN, y + ALTO_ENCABEZADO_TABLA, {
      color: COLOR.borde, grosor: 0.75,
    })
    return y + ALTO_ENCABEZADO_TABLA
  }

  const agregarPaginaContinuacion = () => {
    doc.agregarPagina()
    doc.texto('AutoParts.', MARGEN, 46, { tamano: 13, negrita: true, color: COLOR.texto })
    doc.texto(`Comprobante de compra N° ${numero} · Continuación`, ANCHO_PAGINA - MARGEN, 46, {
      tamano: 8, color: COLOR.tenue, alinear: 'right',
    })
    doc.linea(MARGEN, 56, ANCHO_PAGINA - MARGEN, 56, { color: COLOR.borde, grosor: 0.75 })
    return 74
  }

  let y = yCajas + altoCajas + 26
  doc.texto('DETALLE DE PRODUCTOS', MARGEN, y, { tamano: 8, negrita: true, color: COLOR.primario })
  y = dibujarEncabezadoTabla(y + 8)

  if (!items.length) {
    doc.texto('Este pedido no registra productos.', COL.productoX, y + 18, { tamano: 9, color: COLOR.suave })
    y += 34
  } else {
    items.forEach((item) => {
      const nombreLineas = envolverTexto(item.nombre, COL.productoAncho, 9, true)
      const meta = [
        item.codigo_oem ? `OEM ${item.codigo_oem}` : '',
        item.codigo_interno ? `Cód. ${item.codigo_interno}` : '',
        item.calidad,
      ].filter(Boolean).join(' · ')
      const metaLineas = meta ? envolverTexto(meta, COL.productoAncho, 7.2) : []

      const primeraBase = 15
      const interlineadoNombre = 11.5
      const ultimaBaseNombre = primeraBase + (nombreLineas.length - 1) * interlineadoNombre
      let ultimaBase = ultimaBaseNombre
      if (metaLineas.length) {
        const primeraBaseMeta = ultimaBaseNombre + 10.3
        ultimaBase = primeraBaseMeta + (metaLineas.length - 1) * 9.4
      }
      const altoFila = ultimaBase + 9

      if (y + altoFila > LIMITE_INFERIOR) {
        y = dibujarEncabezadoTabla(agregarPaginaContinuacion())
      }

      const baseFila = y + primeraBase
      nombreLineas.forEach((linea, indice) => {
        doc.texto(linea, COL.productoX, baseFila + indice * interlineadoNombre, {
          tamano: 9, negrita: true, color: COLOR.texto,
        })
      })
      if (metaLineas.length) {
        const baseMeta = y + ultimaBaseNombre + 10.3
        metaLineas.forEach((linea, indice) => {
          doc.texto(linea, COL.productoX, baseMeta + indice * 9.4, { tamano: 7.2, color: COLOR.tenue })
        })
      }
      doc.texto(String(item.cantidad), COL.cantidadDer, baseFila, { tamano: 8.6, color: COLOR.suave, alinear: 'right' })
      doc.texto(formatearDinero(item.precioUnitario), COL.precioDer, baseFila, { tamano: 8.6, color: COLOR.suave, alinear: 'right' })
      doc.texto(formatearDinero(item.subtotal), COL.subtotalDer, baseFila, { tamano: 8.8, negrita: true, color: COLOR.texto, alinear: 'right' })

      y += altoFila
      doc.linea(MARGEN, y, ANCHO_PAGINA - MARGEN, y, { color: COLOR.borde, grosor: 0.6 })
    })
  }

  /* Totales y medio de pago */
  const anchoTotales = 224
  const xTotales = ANCHO_PAGINA - MARGEN - anchoTotales
  const altoTotales = 104
  let yT = y + 22
  if (yT + altoTotales > LIMITE_INFERIOR) yT = agregarPaginaContinuacion()

  doc.texto('MEDIO DE PAGO', MARGEN, yT + 3, { tamano: 7.4, negrita: true, color: COLOR.tenue })
  doc.texto(pagoTexto, MARGEN, yT + 20, { tamano: 9.6, negrita: true, color: COLOR.texto })
  doc.texto('Pago simulado de demostración', MARGEN, yT + 34, { tamano: 8, color: COLOR.suave })

  doc.rectangulo(xTotales, yT, anchoTotales, altoTotales, { relleno: COLOR.fondo, borde: COLOR.borde, grosor: 0.75 })
  const xEtiqueta = xTotales + 14
  const xValor = xTotales + anchoTotales - 14
  let yFila = yT + 22

  doc.texto('Subtotal', xEtiqueta, yFila, { tamano: 8.6, color: COLOR.suave })
  doc.texto(formatearDinero(subtotal), xValor, yFila, { tamano: 8.6, color: COLOR.texto, alinear: 'right' })
  yFila += 17
  doc.texto('IVA incluido (19%)', xEtiqueta, yFila, { tamano: 8.6, color: COLOR.suave })
  doc.texto(formatearDinero(iva), xValor, yFila, { tamano: 8.6, color: COLOR.texto, alinear: 'right' })
  yFila += 17
  doc.texto('Costo de envío', xEtiqueta, yFila, { tamano: 8.6, color: COLOR.suave })
  doc.texto(formatearDinero(costoEnvio), xValor, yFila, { tamano: 8.6, color: COLOR.texto, alinear: 'right' })
  yFila += 13
  doc.linea(xEtiqueta, yFila, xValor, yFila, { color: COLOR.bordeFuerte, grosor: 0.75 })
  yFila += 22
  doc.texto('Total', xEtiqueta, yFila, { tamano: 10.5, negrita: true, color: COLOR.texto })
  doc.texto(formatearDinero(total), xValor, yFila, { tamano: 13, negrita: true, color: COLOR.primario, alinear: 'right' })

  /* Aviso de demostración */
  const aviso = 'Este comprobante corresponde a una compra simulada de demostración. No es una boleta ni una factura tributaria y no acredita un pago real.'
  const lineasAviso = envolverTexto(aviso, ANCHO_CONTENIDO - 24, 7.8)
  const altoAviso = 12 + lineasAviso.length * 10.6 + 3
  let yAviso = yT + altoTotales + 22
  if (yAviso + altoAviso > LIMITE_INFERIOR) yAviso = agregarPaginaContinuacion()

  doc.rectangulo(MARGEN, yAviso, ANCHO_CONTENIDO, altoAviso, {
    relleno: COLOR.fondo, borde: COLOR.borde, grosor: 0.75,
  })
  lineasAviso.forEach((linea, indice) => {
    doc.texto(linea, MARGEN + 12, yAviso + 17 + indice * 10.6, { tamano: 7.8, color: COLOR.suave })
  })

  /* Pie de página en todas las hojas */
  const totalPaginas = doc.paginas.length
  for (let indice = 0; indice < totalPaginas; indice++) {
    doc.usarPagina(indice)
    doc.linea(MARGEN, 798, ANCHO_PAGINA - MARGEN, 798, { color: COLOR.borde, grosor: 0.75 })
    doc.texto(`AutoParts · Comprobante de compra N° ${numero}`, MARGEN, 812, { tamano: 7.4, color: COLOR.tenue })
    doc.texto(`Página ${indice + 1} de ${totalPaginas}`, ANCHO_PAGINA - MARGEN, 812, {
      tamano: 7.4, color: COLOR.tenue, alinear: 'right',
    })
  }

  return doc.construir(`Comprobante de compra ${numero}`)
}
