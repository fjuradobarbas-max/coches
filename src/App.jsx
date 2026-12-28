import { useEffect, useMemo, useState } from 'react'
import { cambiarCoche, configurado, entrar, verCoches, verMiembro, verRegistros } from './firebase.js'
import { Coche, COLORES, Matricula } from './Dibujo.jsx'
import { FormCoche, FormKm, FormRegistro, Ventana } from './Formularios.jsx'
import { prepararFoto } from './foto.js'
import * as L from './logica.js'

const irA = (h) => { location.hash = h }
function useRuta() {
  const leer = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''))
  const [ruta, setRuta] = useState(leer)
  useEffect(() => {
    const f = () => { setRuta(leer()); scrollTo(0, 0) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return ruta
}

export default function App() {
  const [miembro, setMiembro] = useState(undefined)
  useEffect(() => (configurado ? verMiembro(setMiembro) : undefined), [])
  if (!configurado) return <Portada><p>La app está lista, pero todavía falta conectarla a la base de datos de la familia.</p></Portada>
  if (miembro === undefined) return <Portada><p role="status">Arrancando…</p></Portada>
  if (!miembro) return <Entrar />
  return <Garaje miembro={miembro} />
}

const Portada = ({ children }) => (
  <main className="portada">
    <div className="cielo"><Coche color="Rojo" tipo="berlina" /></div>
    <section><h1>Coches de la familia</h1>{children}</section>
  </main>
)

function Entrar() {
  const [error, setError] = useState('')
  const [espera, setEspera] = useState(false)
  async function enviar(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setEspera(true); setError('')
    try { await entrar(f.get('nombre'), f.get('codigo')) } catch (err) {
      setError(err.code === 'permission-denied' ? 'Ese código no es. Revísalo y prueba otra vez.' : 'No se ha podido entrar. Comprueba la conexión y prueba otra vez.')
    }
    setEspera(false)
  }
  return (
    <Portada>
      <form onSubmit={enviar}>
        <label>Tu nombre<input name="nombre" required maxLength={40} autoComplete="given-name" /></label>
        <label>Código familiar<input name="codigo" required autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="principal" disabled={espera}>{espera ? 'Entrando…' : 'Entrar'}</button>
      </form>
      <p>Solo hay que hacerlo una vez en cada móvil.</p>
    </Portada>
  )
}

function Garaje({ miembro }) {
  const ruta = useRuta()
  const [coches, setCoches] = useState(null)
  const [registros, setRegistros] = useState(null)
  const [ventana, setVentana] = useState(null)
  const [aviso, setAviso] = useState('')
  useEffect(() => {
    const mal = () => setAviso('No se pueden leer los datos. Cierra la app y vuelve a abrirla.')
    // Una caché vacía no significa que no haya coches: se espera al servidor.
    const a = verCoches((l, cache) => { if (l.length || !cache || !navigator.onLine) setCoches(l) }, mal)
    const b = verRegistros((l) => setRegistros(l), mal)
    return () => { a(); b() }
  }, [])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 5000)
    return () => clearTimeout(t)
  }, [aviso])
  // Sin cobertura la promesa queda pendiente, pero el cambio ya está guardado en el móvil.
  const hacer = (promesa) => {
    setVentana(null)
    promesa.catch(() => setAviso('No se ha podido guardar el cambio. Prueba otra vez.'))
  }
  const porCoche = useMemo(() => {
    const m = {}
    for (const r of registros ?? []) (m[r.coche] ??= []).push(r)
    return m
  }, [registros])

  if (!coches || !registros) return <Portada><p role="status">{aviso || 'Abriendo el garaje…'}</p></Portada>
  const lista = [...coches].sort((a, b) => (a.creado ?? 0) - (b.creado ?? 0))
  const coche = lista.find((c) => c.id === ruta)
  return (
    <>
      {coche
        ? <Ficha coche={coche} registros={porCoche[coche.id] ?? []} abrir={setVentana} hacer={hacer} avisar={setAviso} />
        : <Inicio coches={lista} porCoche={porCoche} abrir={setVentana} />}
      {ventana && (
        <Ventana titulo={ventana.titulo} cerrar={() => setVentana(null)}>
          {ventana.tipo === 'coche' && <FormCoche coche={ventana.coche} registros={porCoche[ventana.coche?.id] ?? []} hacer={hacer} />}
          {ventana.tipo === 'registro' && <FormRegistro coche={coche} registro={ventana.registro} miembro={miembro} hacer={hacer} />}
          {ventana.tipo === 'km' && <FormKm coche={coche} registros={porCoche[coche.id] ?? []} hacer={hacer} />}
        </Ventana>
      )}
      <div className="toast" role="status" aria-live="polite">{aviso && <p>{aviso}</p>}</div>
    </>
  )
}

const ORDEN = { pasado: 0, pronto: 1, falta: 2, bien: 3 }
const Mas = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" /></svg>
const PALABRA = { pasado: 'Ya toca', pronto: 'Pronto', bien: 'En regla', falta: 'Falta el dato' }

function Inicio({ coches, porCoche, abrir }) {
  const estados = coches.flatMap((c) => [L.estadoAceite(c, porCoche[c.id] ?? []), L.estadoItv(c)].map((e) => ({ ...e, coche: c })))
  const conDatos = estados.filter((e) => e.nivel !== 'falta').sort((a, b) => ORDEN[a.nivel] - ORDEN[b.nivel] || a.quedan / (a.tipo === 'itv' ? 1 : 80) - b.quedan / (b.tipo === 'itv' ? 1 : 80))
  const faltan = estados.length - conDatos.length
  return (
    <main className="inicio">
      <header className="cartel">
        <h1>Próximas salidas</h1>
        {conDatos.length > 0 && <ul>
          {conDatos.slice(0, 5).map((e) => (
            <li key={e.coche.id + e.tipo} className={e.nivel}>
              <a href={'#/' + e.coche.id}>
                <span>{e.tipo === 'aceite' ? 'Aceite' : 'ITV'} <small>{e.coche.modelo} {L.placa(e.coche.matricula)}</small></span>
                <b>{L.distancia(e)}</b>
              </a>
            </li>
          ))}
        </ul>}
        {!coches.length && <p>Añade tu primer coche con el botón +.</p>}
        {faltan > 0 && <p>Faltan {faltan} {faltan === 1 ? 'dato' : 'datos'} de aceite o ITV. Entra en cada coche para ponerlos.</p>}
      </header>
      <div className="garaje">
        {coches.map((c) => {
          const es = [L.estadoAceite(c, porCoche[c.id] ?? []), L.estadoItv(c)]
          const k = L.kilometros(c, porCoche[c.id] ?? [])
          return (
            <a key={c.id} className="tarjeta" href={'#/' + c.id}>
              <Escena c={c} />
              <div className="datos">
                <h2>{c.modelo}</h2>
                <Matricula m={c.matricula} />
                <p>{[c.dueno, k && `${k.estimado ? '~' : ''}${L.miles(k.km)} km`].filter(Boolean).join(' · ')}</p>
                <p className="luces">{es.map((e) => <span key={e.tipo} className={'luz ' + e.nivel}>{e.tipo === 'aceite' ? 'Aceite' : 'ITV'}: {PALABRA[e.nivel].toLowerCase()}</span>)}</p>
              </div>
            </a>
          )
        })}
        <button className="tarjeta nueva" onClick={() => abrir({ tipo: 'coche', titulo: 'Nuevo coche' })}><Mas />Añadir coche</button>
      </div>
    </main>
  )
}

/** La foto del coche o, si aún no tiene, su dibujo. */
const Escena = ({ c, children }) => (
  c.foto
    ? <div className="escena con-foto"><img src={c.foto} alt="" />{children}</div>
    : <div className="escena" style={{ '--fondo': (COLORES[c.color] ?? COLORES.Gris)[2] }}><Coche color={c.color} tipo={c.tipo} />{children}</div>
)

function BotonFoto({ coche, hacer, avisar }) {
  const [espera, setEspera] = useState(false)
  async function elegir(e) {
    const archivo = e.target.files[0]
    e.target.value = ''
    if (!archivo) return
    setEspera(true)
    try { hacer(cambiarCoche(coche.id, { foto: await prepararFoto(archivo) })) } catch { avisar('No se ha podido usar esa foto. Prueba con otra.') }
    setEspera(false)
  }
  return (
    <label className="boton-foto">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="3.500" /></svg>
      {espera ? 'Preparando…' : coche.foto ? 'Cambiar foto' : 'Poner foto'}
      <input type="file" accept="image/*" onChange={elegir} disabled={espera} />
    </label>
  )
}

function Ficha({ coche, registros, abrir, hacer, avisar }) {
  const aceite = L.estadoAceite(coche, registros)
  const itv = L.estadoItv(coche)
  const k = L.kilometros(coche, registros)
  const anos = L.porAnos(registros)
  const total = registros.reduce((s, r) => s + (r.precio ?? 0), 0)
  const editar = () => abrir({ tipo: 'coche', titulo: 'Editar coche', coche })
  return (
    <main className="ficha">
      <nav>
        <button onClick={() => irA('')} aria-label="Volver al garaje"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8" /></svg>Garaje</button>
        <button onClick={editar}>Editar</button>
      </nav>
      <Escena c={coche}><BotonFoto coche={coche} hacer={hacer} avisar={avisar} /></Escena>
      <header>
        <h1>{coche.modelo}</h1>
        <Matricula m={coche.matricula} />
        {coche.dueno && <p>{coche.dueno}</p>}
      </header>
      <section className="cartel" aria-label="Avisos">
        <ul>
          <li className={aceite.nivel}>
            <div>
              <span>Aceite <small>{aceite.nivel === 'falta' ? 'Apunta el último cambio con sus km' : `Toca a los ${L.miles(aceite.toca)} km`}</small></span>
              <b>{L.distancia(aceite)}</b>
            </div>
          </li>
          <li className={itv.nivel}>
            <button onClick={editar}>
              <span>ITV <small>{itv.nivel === 'falta' ? 'Toca aquí para poner cuándo caduca' : `Caduca el ${L.fecha(itv.toca)}`}</small></span>
              <b>{L.distancia(itv)}</b>
            </button>
          </li>
        </ul>
        {itv.quedan > 30 && <a className="calendario" href={L.enlaceCalendario(coche)} target="_blank" rel="noreferrer">Recordar la ITV en el calendario</a>}
      </section>
      <section className="cuenta">
        <button onClick={() => abrir({ tipo: 'km', titulo: 'Kilómetros de hoy' })}>
          <span>{k?.estimado ? 'Km estimados hoy' : 'Kilómetros'}</span>
          <b>{k ? L.miles(k.km) : 'Sin datos'}</b>
          <small>{k?.estimado ? `Últimos reales: ${L.miles(k.conocido)} el ${L.fecha(k.fecha)}. ` : ''}Toca para actualizar</small>
        </button>
        <div><span>Gastado</span><b>{L.euros(total)}</b><small>{registros.length} {registros.length === 1 ? 'visita' : 'visitas'}</small></div>
      </section>
      <section className="historial">
        <h2>Historial</h2>
        {!registros.length && <p className="vacio">Todavía no hay nada apuntado. Pulsa + para añadir el primer cambio.</p>}
        {anos.map((a, i) => (
          <div key={a.ano + i} className="ano">
            <h3><b>{a.ano}</b>{a.total > 0 && <span>{L.euros(a.total)}</span>}</h3>
            <ol>
              {a.registros.map((r) => (
                <li key={r.id}>
                  <span className={'hito' + (r.km == null ? ' sin' : '')}>{r.km == null ? 'km ?' : <><small>km</small>{L.miles(r.km)}</>}</span>
                  <button className="registro" onClick={() => abrir({ tipo: 'registro', titulo: 'Editar registro', registro: r })}>
                    <span className="cabeza"><time>{L.fecha(r.fecha)}</time><b>{r.precio == null ? 'Sin precio' : L.euros(r.precio)}</b></span>
                    <span className="trabajos">{r.trabajos.map((t) => <span key={t} className={t === L.ACEITE ? 'es-aceite' : ''}>{t}</span>)}</span>
                    {r.comentario && <span className="comentario">{r.comentario}</span>}
                    {r.revisar && <span className="revisar">Revisar: {r.revisar}</span>}
                    {r.autor && <small>Apuntado por {r.autor}</small>}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
      <button className="flotante" onClick={() => abrir({ tipo: 'registro', titulo: 'Nuevo registro' })}><Mas />Añadir</button>
    </main>
  )
}
