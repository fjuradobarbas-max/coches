export const COLORES = {
  Negro: ['#23262b', '#0f1114', '#ffc93c'],
  'Azul oscuro': ['#1f3f7a', '#122750', '#ff9d5c'],
  Blanco: ['#fbfcfd', '#c9d2dc', '#4aa8e0'],
  Gris: ['#8b949e', '#5f6771', '#ffd76a'],
  Plata: ['#cfd6dc', '#98a2ac', '#ef7f5a'],
  Azul: ['#2f7fd6', '#1c5597', '#ffd45e'],
  Rojo: ['#d2322d', '#8f1c1a', '#8fd0ef'],
  Verde: ['#2f7d4f', '#1b5133', '#ffd98a'],
  Marrón: ['#7a5238', '#4e3322', '#a9dbe8'],
  Amarillo: ['#f4c020', '#b98a08', '#5aa9d6'],
}
export const TIPOS = { berlina: 'Berlina', compacto: 'Compacto', suv: 'SUV' }
const FORMAS = {
  berlina: {
    cuerpo: 'M13 78C10 62 14 51 30 48L72 42C95 24 116 15 150 15C186 15 208 26 230 43L274 50C298 54 309 62 309 76Q309 84 300 84H22Q14 84 13 78Z',
    cristal: 'M88 42C106 28 124 22 145 22V43ZM152 22C178 22 196 30 214 44L152 43Z',
  },
  compacto: {
    cuerpo: 'M18 78C13 58 16 42 28 34C42 16 70 9 122 9C172 8 200 22 226 42L272 50C297 54 306 62 306 76Q306 84 298 84H27Q19 84 18 78Z',
    cristal: 'M46 36C58 22 76 17 100 16V39ZM107 16C118 15 132 15 146 16V40L107 39ZM153 17C176 20 192 30 208 43L153 40Z',
  },
  suv: {
    cuerpo: 'M15 76C11 56 14 40 26 32C36 12 58 5 118 5C172 4 196 16 222 38L274 45C299 49 308 58 308 74Q308 82 299 82H24Q16 82 15 76Z',
    cristal: 'M44 34C54 18 72 13 100 12V36ZM107 12C120 11 134 11 146 12V37L107 36ZM153 13C174 16 190 26 206 39L153 37Z',
  },
}
const Rueda = ({ x }) => (
  <g>
    <circle cx={x} cy="82" r="21" fill="#15171a" />
    <circle cx={x} cy="82" r="13" fill="#c8ced4" />
    {[0, 72, 144, 216, 288].map((g) => <path key={g} d={`M${x} 82V70`} stroke="#5b636b" strokeWidth="4" transform={`rotate(${g} ${x} 82)`} />)}
    <circle cx={x} cy="82" r="3.500" fill="#5b636b" />
  </g>
)
/** Un coche de lado, con la forma y el color de verdad. */
export function Coche({ color, tipo }) {
  const [claro, oscuro] = COLORES[color] ?? COLORES.Gris
  const f = FORMAS[tipo] ?? FORMAS.berlina
  const id = 'c' + tipo + color.replace(/\W/g, '')
  return (
    <svg className="coche" viewBox="0 0 320 108" aria-hidden="true">
      <clipPath id={id}><path d={f.cuerpo} /></clipPath>
      <ellipse cx="160" cy="102" rx="146" ry="4.500" fill="#000" opacity=".35" />
      <path d={f.cuerpo} fill={claro} />
      <g clipPath={`url(#${id})`}>
        <path d="M0 64C90 58 220 58 320 66V110H0Z" fill={oscuro} />
        <path d="M22 51C100 44 210 45 292 56" stroke="#fff" strokeOpacity=".35" strokeWidth="2" fill="none" />
        <path d="M284 54L312 62V69L290 64Z" fill="#fff6d0" />
        <path d="M8 52L34 51L30 60L8 62Z" fill="#e0302b" />
      </g>
      <path d={f.cristal} fill="#a9c4d6" />
      <path d={f.cristal} fill="#22303c" opacity=".55" />
      <path d="M149 46V80M112 53H124M184 54H196" stroke="#000" strokeOpacity=".4" strokeWidth="2" strokeLinecap="round" />
      <Rueda x={70} />
      <Rueda x={250} />
    </svg>
  )
}
export const Matricula = ({ m }) => {
  const es = /^\d{4}[A-Z]{3}$/.test(m)
  return <span className="matricula"><i aria-hidden="true">{es ? 'E' : ''}</i><b>{es ? m.slice(0, 4) + ' ' + m.slice(4) : m}</b></span>
}
