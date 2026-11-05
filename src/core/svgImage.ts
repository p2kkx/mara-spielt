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
