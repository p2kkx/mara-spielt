/**
 * Renders an SVG file onto a square canvas. `edit` may change the parsed SVG first (e.g. drop the
 * colour layers to keep only the outline). Width and height are set explicitly because some
 * browsers cannot draw an SVG that has only a viewBox.
 */
export async function rasterizeSvg(url: string, size: number, edit?: (svg: SVGSVGElement) => void): Promise<HTMLCanvasElement> {
  const text = await (await fetch(url)).text()
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement as unknown as SVGSVGElement
  edit?.(svg)
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  const objectUrl = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    image.src = objectUrl
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    canvas.getContext('2d')!.drawImage(image, 0, 0, size, size)
    return canvas
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Renders a raster image (png, jpg, webp) onto a square canvas. 'cover' crops the middle (photos for
 * puzzles); 'contain' keeps the whole image on a white background (line drawings).
 */
export async function rasterizeImage(url: string, size: number, fit: 'cover' | 'contain'): Promise<HTMLCanvasElement> {
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const scale = (fit === 'cover' ? Math.max : Math.min)(size / image.naturalWidth, size / image.naturalHeight)
  const w = image.naturalWidth * scale
  const h = image.naturalHeight * scale
  if (fit === 'contain') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)
  }
  ctx.drawImage(image, (size - w) / 2, (size - h) / 2, w, h)
  return canvas
}
