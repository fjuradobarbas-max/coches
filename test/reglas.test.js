import test, { after, before } from 'node:test'
import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'

const CODIGO = 'codigo-de-prueba-1234'
const coche = { modelo: 'Prueba', matricula: '0000XXX' }
let env
const db = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore()
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-reglas', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
})
after(() => env.cleanup())

test('acceso solo con el código familiar', async () => {
  await assertFails(setDoc(doc(db('ana'), 'miembros/ana'), { nombre: 'Ana', codigo: CODIGO }))
  await assertFails(setDoc(doc(db('ana'), 'ajustes/acceso'), { codigo: 'corto' }))
  await assertSucceeds(setDoc(doc(db('ana'), 'ajustes/acceso'), { codigo: CODIGO }))
  await assertFails(getDoc(doc(db('ana'), 'ajustes/acceso')))
  await assertFails(setDoc(doc(db('ana'), 'miembros/ana'), { nombre: 'Ana', codigo: 'otro-codigo-malo' }))
  await assertFails(setDoc(doc(db('ana'), 'miembros/ana'), { nombre: 'Ana' }))
  await assertSucceeds(setDoc(doc(db('ana'), 'miembros/ana'), { nombre: 'Ana', codigo: CODIGO }))
  // Nadie puede cambiar el código, ni dentro ni fuera.
  await assertFails(setDoc(doc(db('ana'), 'ajustes/acceso'), { codigo: 'otro-codigo-1234' }))
  await assertFails(setDoc(doc(db('eva'), 'ajustes/acceso'), { codigo: 'otro-codigo-1234' }))
  await assertFails(setDoc(doc(db('ana'), 'miembros/eva'), { nombre: 'Eva', codigo: CODIGO }))
})

test('los coches y el historial solo los ve y cambia la familia', async () => {
  await assertSucceeds(setDoc(doc(db('ana'), 'coches/c1'), coche))
  await assertSucceeds(setDoc(doc(db('ana'), 'registros/r1'), { coche: 'c1', trabajos: ['ITV'] }))
  for (const uid of [null, 'eva']) {
    await assertFails(getDocs(collection(db(uid), 'coches')))
    await assertFails(getDocs(collection(db(uid), 'registros')))
    await assertFails(getDoc(doc(db(uid), 'miembros/ana')))
    await assertFails(setDoc(doc(db(uid), 'coches/c2'), coche))
    await assertFails(deleteDoc(doc(db(uid), 'registros/r1')))
  }
  await assertSucceeds(setDoc(doc(db('leo'), 'miembros/leo'), { nombre: 'Leo', codigo: CODIGO }))
  await assertSucceeds(getDocs(collection(db('leo'), 'coches')))
  await assertSucceeds(deleteDoc(doc(db('leo'), 'registros/r1')))
})
