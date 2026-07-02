// Pack/unpack an 8-digit hex color (#RRGGBBAA) for tokens that support alpha,
// so we can drive them with a plain <input type="color"> (hex-only) plus a separate
// 0-100 opacity control.

export function splitColor(value: string | undefined): { hex: string; alpha: number } {
  if (!value) return { hex: "#000000", alpha: 100 };
  if (value.length === 9) {
    const alphaHex = value.slice(7, 9);
    const alpha = Math.round((parseInt(alphaHex, 16) / 255) * 100);
    return { hex: value.slice(0, 7), alpha };
  }
  return { hex: value.slice(0, 7), alpha: 100 };
}

export function combineColor(hex: string, alpha: number): string {
  if (alpha >= 100) return hex;
  const alphaHex = Math.round((alpha / 100) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${alphaHex}`;
}
