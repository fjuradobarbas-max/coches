export const ACEITE = 'Aceite y filtro'
export const TRABAJOS = [
  ACEITE, 'Filtro de aire', 'Filtro de habitáculo', 'Filtro de combustible', 'Pastillas', 'Discos',
  'Ruedas', 'Batería', 'Distribución', 'Bomba de agua', 'ITV', 'Seguro',
]
export const CADA_ACEITE = 30000
const AVISO_KM = 2000
const AVISO_DIAS = 30
const DIA = 86400000

export const hoy = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const aUTC = (f) => Date.parse(f + 'T00:00:00Z')
export const dias = (desde, hasta) => Math.round((aUTC(hasta) - aUTC(desde)) / DIA)
export const sumarDias = (f, n) => new Date(aUTC(f) + n * DIA).toISOString().slice(0, 10)

export const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.')
export const euros = (n) => {
  const [e, c] = Math.abs(n).toFixed(2).split('.')
  return miles(+e) + (c === '00' ? '' : ',' + c) + '\u00a0€'
}
export const fecha = (f) => (f ? f.split('-').reverse().join('/') : 'Sin fecha')
export const placa = (m) => m.replace(/^(\d{4})([A-Z]{3})$/, '$1 $2')
export const limpiarMatricula = (m) => m.toUpperCase().replace(/[^A-Z0-9]/g, '')

/** "125.000" → 125000; vacío → null */
export function leerKm(t) {
  const n = String(t ?? '').replace(/\D/g, '')
  return n ? +n : null
}
/** "1.305", "1305,50" o "1305.5" → número; vacío → null; ilegible → NaN */
export function leerPrecio(t) {
  let s = String(t ?? '').replace(/[€\s]/g, '')
  if (!s) return null
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  return /^\d+(\.\d+)?$/.test(s) ? Math.round(+s * 100) / 100 : NaN
}
/** Escrito a mano, "aceite" también cuenta para el aviso. */
export const normalizarTrabajo = (t) => {
  const s = t.trim().replace(/\s+/g, ' ')
  if (/^(cambio de )?aceite( y filtro)?$/i.test(s)) return ACEITE
  return TRABAJOS.find((x) => x.toLowerCase() === s.toLowerCase()) ?? s
}

const orden = (r) => r.fecha || r.orden || ''
/** Lo más nuevo primero. Lo que no tiene fecha conserva su sitio aproximado. */
export const ordenar = (rs) =>
  [...rs].sort((a, b) => orden(b).localeCompare(orden(a)) || (b.km ?? 0) - (a.km ?? 0) || (b.creado ?? 0) - (a.creado ?? 0))

/** Km conocidos y, si hay datos para calcular el ritmo, km estimados hoy. */
export function kilometros(coche, registros, dia = hoy()) {
  const puntos = registros.filter((r) => r.fecha && r.km != null && r.fecha <= dia).map((r) => ({ f: r.fecha, km: r.km }))
  if (coche.km != null && coche.kmFecha) puntos.push({ f: coche.kmFecha, km: coche.km })
  if (!puntos.length) {
    const sueltos = registros.map((r) => r.km).filter((k) => k != null)
    return sueltos.length ? { km: Math.max(...sueltos), estimado: false, fecha: '' } : null
  }
  puntos.sort((a, b) => a.f.localeCompare(b.f) || a.km - b.km)
  const ult = puntos.at(-1)
  const ini = puntos.find((p) => dias(p.f, ult.f) <= 730)
  const tramo = dias(ini.f, ult.f)
  const pasados = dias(ult.f, dia)
  if (pasados < 15 || tramo < 60 || ult.km <= ini.km) return { km: ult.km, estimado: false, fecha: ult.f }
  const ritmo = (ult.km - ini.km) / tramo
  return { km: Math.round((ult.km + ritmo * pasados) / 10) * 10, estimado: true, fecha: ult.f, conocido: ult.km }
}

export function estadoAceite(coche, registros, dia = hoy()) {
  const cada = coche.aceiteCada || CADA_ACEITE
  const ult = ordenar(registros).find((r) => r.trabajos.includes(ACEITE) && r.km != null)
  if (!ult) return { tipo: 'aceite', nivel: 'falta' }
  const toca = ult.km + cada
  const k = kilometros(coche, registros, dia)
  const quedan = toca - Math.max(k.km, ult.km)
  return { tipo: 'aceite', nivel: quedan <= 0 ? 'pasado' : quedan <= AVISO_KM ? 'pronto' : 'bien', quedan, toca, estimado: k.estimado, desde: ult }
}

export function estadoItv(coche, dia = hoy()) {
  if (!coche.itv) return { tipo: 'itv', nivel: 'falta' }
  const quedan = dias(dia, coche.itv)
  return { tipo: 'itv', nivel: quedan < 0 ? 'pasado' : quedan <= AVISO_DIAS ? 'pronto' : 'bien', quedan, toca: coche.itv }
}

/** Texto corto para el panel, como las distancias de un cartel de autovía. */
export function distancia(e) {
  if (e.nivel === 'falta') return 'sin datos'
  if (e.tipo === 'aceite') {
    const n = (e.estimado ? '~' : '') + miles(Math.abs(e.quedan)) + ' km'
    return e.quedan < 0 ? 'pasado ' + n : e.quedan === 0 ? 'toca ya' : n
  }
  if (e.quedan === 0) return 'hoy'
  const d = Math.abs(e.quedan)
  const t = d === 1 ? '1 día' : d < 90 ? `${d} días` : `${Math.round(d / 30.4)} meses`
  return e.quedan < 0 ? 'caducada ' + t : t
}

export const porAnos = (registros) => {
  const grupos = []
  for (const r of ordenar(registros)) {
    const ano = orden(r).slice(0, 4) || 'Sin fecha'
    if (grupos.at(-1)?.ano !== ano) grupos.push({ ano, registros: [], total: 0 })
    grupos.at(-1).registros.push(r)
    grupos.at(-1).total += r.precio ?? 0
  }
  return grupos
}

/** Recordatorio un mes antes, para el calendario del móvil. */
export function enlaceCalendario(coche) {
  const f = sumarDias(coche.itv, -AVISO_DIAS)
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Pedir cita ITV: ${coche.modelo} ${placa(coche.matricula)}`,
    dates: `${f.replace(/-/g, '')}/${sumarDias(f, 1).replace(/-/g, '')}`,
    details: `La ITV caduca el ${fecha(coche.itv)}.`,
  })
  return 'https://calendar.google.com/calendar/render?' + q
}
