import { useEffect, useRef, useState } from 'react'
import { borrarCoche, borrarRegistro, cambiarCoche, guardar, guardarRegistro, nuevoId } from './firebase.js'
import { Coche, COLORES, TIPOS } from './Dibujo.jsx'
import * as L from './logica.js'

export function Ventana({ titulo, cerrar, children }) {
  const ref = useRef()
  useEffect(() => { ref.current.showModal() }, [])
  return (
    <dialog ref={ref} onClose={cerrar} aria-label={titulo}>
      <header><h2>{titulo}</h2><button type="button" onClick={() => ref.current.close()} aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button></header>
      {children}
    </dialog>
  )
}

/** Borrar pide un segundo toque. */
function Borrar({ texto, seguro, alBorrar }) {
  const [listo, setListo] = useState(false)
  return <button type="button" className="borrar" onClick={() => (listo ? alBorrar() : setListo(true))}>{listo ? seguro : texto}</button>
}

const KM = { inputMode: 'numeric', autoComplete: 'off', placeholder: '125.000' }

export function FormRegistro({ coche, registro, miembro, hacer }) {
  const [trabajos, setTrabajos] = useState(registro?.trabajos ?? [])
  const [otro, setOtro] = useState('')
  const [error, setError] = useState('')
  const opciones = [...L.TRABAJOS, ...trabajos.filter((t) => !L.TRABAJOS.includes(t))]
  const alternar = (t) => setTrabajos((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]))
  const conOtro = () => {
    const t = L.normalizarTrabajo(otro)
    return t && !trabajos.includes(t) ? [...trabajos, t] : trabajos
  }
  const anadir = () => { setTrabajos(conOtro()); setOtro('') }

  function enviar(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const todos = conOtro()
    const precio = L.leerPrecio(f.get('precio'))
    if (!todos.length) return setError('Elige o escribe qué se le ha hecho.')
    if (Number.isNaN(precio)) return setError('Revisa el precio. Por ejemplo: 95,50')
    const fecha = f.get('fecha')
    const { revisar, ...previo } = registro ?? {}
    const itv = f.get('itv')
    hacer(guardarRegistro({
      ...previo,
      id: registro?.id ?? nuevoId('registros'),
      coche: coche.id,
      trabajos: todos,
      fecha,
      orden: fecha || registro?.fecha || registro?.orden || L.hoy(),
      km: L.leerKm(f.get('km')),
      precio,
      comentario: f.get('comentario').trim(),
      autor: registro ? registro.autor ?? '' : miembro.nombre,
      creado: registro?.creado ?? Date.now(),
    }, itv && itv !== coche.itv ? { itv } : null))
  }
  return (
    <form onSubmit={enviar}>
      {registro?.revisar && <p className="revisar">Revisar: {registro.revisar} Al guardar se quita este aviso.</p>}
      <fieldset>
        <legend>¿Qué se le ha hecho?</legend>
        <div className="fichas">
          {opciones.map((t) => <button type="button" key={t} aria-pressed={trabajos.includes(t)} onClick={() => alternar(t)}>{t}</button>)}
        </div>
        <div className="otro">
          <input id="otro" aria-label="Otra cosa" placeholder="Otra cosa" maxLength={60} value={otro} onChange={(e) => setOtro(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); anadir() } }} />
          <button type="button" onClick={anadir} disabled={!otro.trim()}>Añadir</button>
        </div>
      </fieldset>
      <div className="dos">
        <label>Fecha<input type="date" name="fecha" defaultValue={registro ? registro.fecha : L.hoy()} max={L.hoy()} /></label>
        <label>Kilómetros<input name="km" {...KM} defaultValue={registro?.km != null ? L.miles(registro.km) : ''} /></label>
      </div>
      <label>Precio (€)<input name="precio" inputMode="decimal" autoComplete="off" placeholder="95,50" defaultValue={registro?.precio != null ? L.euros(registro.precio).replace(/\s€/, '') : ''} /></label>
      {trabajos.includes('ITV') && <label>ITV válida hasta<input type="date" name="itv" defaultValue={registro ? coche.itv ?? '' : ''} /></label>}
      <label>Comentarios<textarea name="comentario" rows={3} maxLength={1000} defaultValue={registro?.comentario ?? ''} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="principal">Guardar</button>
      {registro && <Borrar texto="Borrar registro" seguro="Toca otra vez para borrarlo" alBorrar={() => hacer(borrarRegistro(registro.id))} />}
    </form>
  )
}

export function FormCoche({ coche, registros, hacer }) {
  const [color, setColor] = useState(coche?.color ?? 'Gris')
  const [tipo, setTipo] = useState(coche?.tipo ?? 'berlina')
  function enviar(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const datos = {
      modelo: f.get('modelo').trim(),
      matricula: L.limpiarMatricula(f.get('matricula')),
      dueno: f.get('dueno').trim(),
      color, tipo,
      itv: f.get('itv'),
      aceiteCada: L.leerKm(f.get('aceite')) || L.CADA_ACEITE,
    }
    if (coche) return hacer(cambiarCoche(coche.id, datos))
    const km = L.leerKm(f.get('km'))
    const id = nuevoId('coches')
    hacer(guardar('coches', { ...datos, id, km, kmFecha: km == null ? '' : L.hoy(), creado: Date.now() }))
    location.hash = '#/' + id
  }
  return (
    <form onSubmit={enviar}>
      <div className="muestra" style={{ '--fondo': COLORES[color][2] }}><Coche color={color} tipo={tipo} /></div>
      <label>Modelo<input name="modelo" required maxLength={60} placeholder="Peugeot 508" defaultValue={coche?.modelo} /></label>
      <div className="dos">
        <label>Matrícula<input name="matricula" required maxLength={12} autoCapitalize="characters" autoComplete="off" placeholder="1234 ABC" defaultValue={coche && L.placa(coche.matricula)} /></label>
        <label>¿De quién es?<input name="dueno" maxLength={40} defaultValue={coche?.dueno} /></label>
      </div>
      <fieldset><legend>Forma</legend><div className="fichas">
        {Object.entries(TIPOS).map(([t, n]) => <button type="button" key={t} aria-pressed={tipo === t} onClick={() => setTipo(t)}>{n}</button>)}
      </div></fieldset>
      <fieldset><legend>Color</legend><div className="colores">
        {Object.entries(COLORES).map(([n, [c]]) => <button type="button" key={n} aria-label={n} title={n} aria-pressed={color === n} style={{ background: c }} onClick={() => setColor(n)} />)}
      </div></fieldset>
      <div className="dos">
        <label>La ITV caduca el<input type="date" name="itv" defaultValue={coche?.itv ?? ''} /></label>
        <label>Aceite cada (km)<input name="aceite" {...KM} placeholder="30.000" defaultValue={L.miles(coche?.aceiteCada ?? L.CADA_ACEITE)} /></label>
      </div>
      {!coche && <label>Kilómetros de hoy<input name="km" {...KM} /></label>}
      <button className="principal">Guardar</button>
      {coche?.foto && <Borrar texto="Quitar la foto" seguro="Toca otra vez para quitar la foto" alBorrar={() => hacer(cambiarCoche(coche.id, { foto: '' }))} />}
      {coche && <Borrar texto="Borrar coche" seguro={`Toca otra vez para borrar el coche y sus ${registros.length} registros`} alBorrar={() => { location.hash = ''; hacer(borrarCoche(coche.id, registros)) }} />}
    </form>
  )
}

export function FormKm({ coche, registros, hacer }) {
  const [error, setError] = useState('')
  const maximo = Math.max(0, coche.km ?? 0, ...registros.map((r) => r.km ?? 0))
  const [seguro, setSeguro] = useState(null)
  function enviar(e) {
    e.preventDefault()
    const km = L.leerKm(new FormData(e.currentTarget).get('km'))
    if (km == null) return setError('Escribe los kilómetros que marca el coche.')
    if (km < maximo && seguro !== km) { setSeguro(km); return setError(`Son menos que los últimos apuntados (${L.miles(maximo)}). Si están bien, pulsa Guardar otra vez.`) }
    hacer(cambiarCoche(coche.id, { km, kmFecha: L.hoy() }))
  }
  return (
    <form onSubmit={enviar}>
      <label>¿Qué marca el cuentakilómetros?<input name="km" autoFocus {...KM} placeholder={maximo ? L.miles(maximo) : '125.000'} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="principal">Guardar</button>
    </form>
  )
}
