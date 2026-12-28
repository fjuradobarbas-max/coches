const LADO = 1200
const MAXIMO = 400_000 // Firestore admite 1 MB por coche; así sobra sitio y carga rápido.

/** Reduce la foto en el propio móvil. Al redibujarla se pierden también la ubicación y demás datos ocultos. */
export async function prepararFoto(archivo) {
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const escala = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * escala)
    c.height = Math.round(img.naturalHeight * escala)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(img, 0, 0, c.width, c.height)
    for (const calidad of [0.8, 0.65, 0.5, 0.35]) {
      const datos = c.toDataURL('image/jpeg', calidad)
      if (datos.length <= MAXIMO) return datos
    }
    throw new Error('Foto demasiado grande')
  } finally {
    URL.revokeObjectURL(url)
  }
}
