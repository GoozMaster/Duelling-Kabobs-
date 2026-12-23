/**
 * A geoPath drawing context that rounds every coordinate to two decimals.
 *
 * geoPath writes full-precision floats, which is a lot of bytes for sub-pixel
 * detail nobody can see. The server draws the first frame with this and the
 * drag enhancement redraws with it, so taking over produces character-identical
 * path data and cannot nudge anything by a fraction of a pixel.
 */
export function roundedContext() {
  let d = ""
  return {
    // Called once per shape; result() is what clears the string.
    beginPath() {},
    moveTo(x: number, y: number) {
      d += `M${x.toFixed(2)},${y.toFixed(2)}`
    },
    lineTo(x: number, y: number) {
      d += `L${x.toFixed(2)},${y.toFixed(2)}`
    },
    // Only point geometry calls this, and nothing here draws any.
    arc() {},
    closePath() {
      d += "Z"
    },
    result() {
      const out = d
      d = ""
      return out
    },
  }
}
