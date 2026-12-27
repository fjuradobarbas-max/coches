import test from 'node:test'
import assert from 'node:assert/strict'
import * as L from '../src/logica.js'

const r = (fecha, km, trabajos = [L.ACEITE], mas = {}) => ({ fecha, km, trabajos, ...mas })

test('lee km y precios escritos a la española', () => {
  assert.equal(L.leerKm('125.000'), 125000)
  assert.equal(L.leerKm(''), null)
  assert.equal(L.leerPrecio('1.305'), 1305)
  assert.equal(L.leerPrecio('1.305,50 €'), 1305.5)
  assert.equal(L.leerPrecio('95.5'), 95.5)
  assert.equal(L.leerPrecio(''), null)
  assert.ok(Number.isNaN(L.leerPrecio('mucho')))
  assert.equal(L.euros(1305.5), '1.305,50\u00a0€')
  assert.equal(L.miles(250000), '250.000')
})

test('aceite: avisa a los 30.000 km del último cambio', () => {
  const c = { km: 129000, kmFecha: '2026-06-01' }
  const rs = [r('2026-01-01', 100000)]
  assert.equal(L.estadoAceite(c, rs, '2026-06-02').nivel, 'pronto')
  assert.equal(L.estadoAceite({ ...c, km: 131000 }, rs, '2026-06-02').nivel, 'pasado')
  assert.equal(L.estadoAceite({ ...c, km: 110000 }, rs, '2026-06-02').nivel, 'bien')
  assert.equal(L.estadoAceite(c, [r('2026-01-01', 5, ['Ruedas'])], '2026-06-02').nivel, 'falta')
  assert.equal(L.estadoAceite({}, [], '2026-06-02').nivel, 'falta')
})

test('estima los km de hoy por el ritmo del último tramo', () => {
  const k = L.kilometros({}, [r('2025-01-01', 100000), r('2025-04-11', 110000)], '2025-05-11')
  assert.deepEqual([k.km, k.estimado], [113000, true])
  assert.equal(L.kilometros({ km: 112000, kmFecha: '2025-05-10' }, [r('2025-01-01', 100000)], '2025-05-11').km, 112000)
})

test('itv: vacía, próxima y caducada', () => {
  assert.equal(L.estadoItv({}, '2026-01-01').nivel, 'falta')
  assert.equal(L.estadoItv({ itv: '2026-01-20' }, '2026-01-01').nivel, 'pronto')
  assert.equal(L.estadoItv({ itv: '2025-12-31' }, '2026-01-01').nivel, 'pasado')
  assert.equal(L.distancia(L.estadoItv({ itv: '2025-12-31' }, '2026-01-01')), 'caducada 1 día')
})

test('lo que no tiene fecha conserva su sitio', () => {
  const g = L.porAnos([r('2026-05-25', 3), { ...r('', null), orden: '2026-01-02' }, r('2026-01-01', 2), r('2025-01-01', 1)])
  assert.deepEqual(g.map((x) => [x.ano, x.registros.map((y) => y.fecha)]), [['2026', ['2026-05-25', '', '2026-01-01']], ['2025', ['2025-01-01']]])
})

test('aceite escrito a mano también cuenta', () => {
  assert.equal(L.normalizarTrabajo('cambio de aceite'), L.ACEITE)
  assert.equal(L.normalizarTrabajo('Aceite caja de cambios'), 'Aceite caja de cambios')
})
