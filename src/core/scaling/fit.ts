export const STAGE_W = 1600
export const STAGE_H = 1000

/** Largest uniform scale that fits the stage into the view, centred (letterbox). */
export function fitScale(viewW: number, viewH: number, stageW = STAGE_W, stageH = STAGE_H) {
  const scale = Math.max(0.01, Math.min(viewW / stageW, viewH / stageH))
  return { scale, offsetX: Math.max(0, (viewW - stageW * scale) / 2), offsetY: Math.max(0, (viewH - stageH * scale) / 2) }
}
