import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, initializeFirestore, onSnapshot, persistentLocalCache,
  persistentMultipleTabManager, setDoc, updateDoc, writeBatch,
} from 'firebase/firestore'
import { firebaseConfig } from './config.js'

const pruebas = import.meta.env.VITE_EMULADOR === '1'
const config = pruebas ? { apiKey: 'demo', projectId: 'demo-coches' } : firebaseConfig
export const configurado = !!config

let auth, db
if (configurado) {
  const app = initializeApp(config)
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
  // Con caché en el móvil se abre al instante y se puede apuntar sin cobertura.
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
  if (pruebas) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  navigator.storage?.persist?.().catch(() => {})
}

/** Avisa con el miembro conectado, o con null si este móvil aún no ha entrado. */
export function verMiembro(cb) {
  let quitar = () => {}
  const fin = onAuthStateChanged(auth, (u) => {
    quitar()
    if (!u) return cb(null)
    quitar = onSnapshot(
      doc(db, 'miembros', u.uid),
      { includeMetadataChanges: true },
      // Hasta que el servidor acepta el código, la entrada no cuenta.
      (s) => { if (s.metadata.hasPendingWrites) return; if (s.exists()) cb({ uid: u.uid, nombre: s.data().nombre }); else if (!s.metadata.fromCache) cb(null) },
      () => cb(null),
    )
  })
  return () => { quitar(); fin() }
}

export const normalizarCodigo = (c) =>
  c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+/g)?.join('-') ?? ''

export async function entrar(nombre, codigo) {
  const u = auth.currentUser ?? (await signInAnonymously(auth)).user
  await setDoc(doc(db, 'miembros', u.uid), { nombre: nombre.trim(), codigo: normalizarCodigo(codigo) })
}

const lista = (nombre) => (cb, error) =>
  onSnapshot(collection(db, nombre), (s) => cb(s.docs.map((d) => ({ ...d.data(), id: d.id })), s.metadata.fromCache), error)
export const verCoches = lista('coches')
export const verRegistros = lista('registros')

export const nuevoId = (nombre) => doc(collection(db, nombre)).id
export const guardar = (nombre, { id, ...datos }) => setDoc(doc(db, nombre, id), datos)
export const cambiarCoche = (id, datos) => updateDoc(doc(db, 'coches', id), datos)
export const borrarRegistro = (id) => deleteDoc(doc(db, 'registros', id))

/** Guarda el registro y, si trae datos nuevos del coche (ITV), los dos a la vez. */
export function guardarRegistro({ id, ...datos }, cambiosCoche) {
  const b = writeBatch(db)
  b.set(doc(db, 'registros', id), datos)
  if (cambiosCoche) b.update(doc(db, 'coches', datos.coche), cambiosCoche)
  return b.commit()
}
export function borrarCoche(id, registros) {
  const b = writeBatch(db)
  b.delete(doc(db, 'coches', id))
  for (const r of registros) b.delete(doc(db, 'registros', r.id))
  return b.commit()
}
