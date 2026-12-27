// Carga inicial: node scripts/cargar.mjs datos.json CODIGO [--emulador]
// Crea el código familiar (solo la primera vez), entra, sube los coches y el historial, y sale.
import { readFileSync } from 'node:fs'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, deleteUser, getAuth, signInAnonymously } from 'firebase/auth'
import { connectFirestoreEmulator, deleteDoc, doc, getDocs, collection, getFirestore, setDoc, writeBatch } from 'firebase/firestore'
import { firebaseConfig } from '../src/config.js'

const [archivo, codigo, emulador] = process.argv.slice(2)
const { coches, registros } = JSON.parse(readFileSync(archivo, 'utf8'))
const app = initializeApp(emulador ? { apiKey: 'demo', projectId: 'demo-coches' } : firebaseConfig)
const auth = getAuth(app), db = getFirestore(app)
if (emulador) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
const { user } = await signInAnonymously(auth)
const yo = doc(db, 'miembros', user.uid)
await setDoc(doc(db, 'ajustes/acceso'), { codigo }).catch(() => console.log('El código ya existía'))
await setDoc(yo, { nombre: 'Carga inicial', codigo })
if ((await getDocs(collection(db, 'coches'))).size) console.log('Ya hay coches: no se toca nada')
else {
  const b = writeBatch(db)
  coches.forEach(({ id, ...c }, i) => b.set(doc(db, 'coches', id), { ...c, creado: i + 1 }))
  registros.forEach(({ id, ...r }, i) => b.set(doc(db, 'registros', id), { ...r, creado: i + 1 }))
  await b.commit()
  console.log(`Subidos ${coches.length} coches y ${registros.length} registros`)
}
await deleteDoc(yo)
await deleteUser(user)
process.exit()
