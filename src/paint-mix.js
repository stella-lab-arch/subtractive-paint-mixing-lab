/**
 * Zero-Dependency Kubelka-Munk Subtractive Paint Mixing & CIE Lab Delta E Engine.
 *
 * Why RGB linear averaging fails for paint:
 *   Mixing Blue (#0057B7) + Yellow (#FFD700) in linear RGB yields gray-olive,
 *   because RGB models additive light rather than pigment light absorption.
 *   Modeling each channel's Kubelka-Munk K/S (absorption / scattering) ratio
 *   and mixing weighted K/S values produces realistic subtractive greens, purples,
 *   and earth tones in pure JavaScript.
 *
 * Interactive 3D browser game & paint recipe calculator:
 *   https://swirlpaintgame.com/
 *   https://swirlpaintgame.com/color-mixing-calculator
 */

export function hexToRgb(hex) {
  const clean = String(hex).trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid 6-digit hex color: ${hex}`);
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function rgbToHex([r, g, b]) {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function srgbToLinear(c255) {
  const c = c255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(lin) {
  const clamped = Math.max(0, Math.min(1, lin));
  const v = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(v * 255);
}

/**
 * Convert reflectance R in (0, 1] to Kubelka-Munk absorption/scattering ratio K/S.
 */
function reflectanceToKS(R) {
  const r = Math.max(0.002, Math.min(0.999, R));
  return ((1 - r) * (1 - r)) / (2 * r);
}

/**
 * Invert Kubelka-Munk K/S back to reflectance R in [0, 1].
 */
function ksToReflectance(ks) {
  return 1 + ks - Math.sqrt(ks * ks + 2 * ks);
}

/**
 * Mix weighted hex pigments via simplified 3-channel Kubelka-Munk K/S blending.
 * @param {Array<{ hex: string, weight: number }>} parts
 * @returns {{ hex: string, rgb: [number, number, number], lab: [number, number, number] }}
 */
export function mixPigmentsKM(parts) {
  const valid = parts.filter((p) => p && Number(p.weight) > 0);
  if (valid.length === 0) {
    throw new Error("At least one pigment with positive weight is required.");
  }

  const totalWeight = valid.reduce((sum, p) => sum + Number(p.weight), 0);
  const ksMix = [0, 0, 0];

  for (const part of valid) {
    const w = Number(part.weight) / totalWeight;
    const rgb = hexToRgb(part.hex);
    for (let ch = 0; ch < 3; ch++) {
      const refl = srgbToLinear(rgb[ch]);
      ksMix[ch] += w * reflectanceToKS(refl);
    }
  }

  const outRgb = [
    linearToSrgb(ksToReflectance(ksMix[0])),
    linearToSrgb(ksToReflectance(ksMix[1])),
    linearToSrgb(ksToReflectance(ksMix[2])),
  ];

  return {
    hex: rgbToHex(outRgb),
    rgb: outRgb,
    lab: rgbToLab(outRgb),
  };
}

/**
 * Convert sRGB [0..255, 0..255, 0..255] to CIE Lab (D65 illuminant, 2 deg observer).
 */
export function rgbToLab([r, g, b]) {
  const rl = srgbToLinear(r);
  const gl = srgbToLinear(g);
  const bl = srgbToLinear(b);

  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750) / 1.00000;
  const z = (rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/**
 * Classic CIE76 perceptual color distance in CIE Lab space.
 */
export function deltaE76(hexA, hexB) {
  const [L1, a1, b1] = rgbToLab(hexToRgb(hexA));
  const [L2, a2, b2] = rgbToLab(hexToRgb(hexB));
  return Math.hypot(L1 - L2, a1 - a2, b1 - b2);
}

/**
 * Full CIEDE2000 perceptual color difference (Sharma et al. 2005).
 */
export function deltaE2000(hexA, hexB) {
  const [L1, a1, b1] = rgbToLab(hexToRgb(hexA));
  const [L2, a2, b2] = rgbToLab(hexToRgb(hexB));

  const rad = (deg) => (deg * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;

  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cbar = (C1 + C2) / 2;
  const Cbar7 = Math.pow(Cbar, 7);
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + Math.pow(25, 7))));

  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);

  const hAngle = (b, ap) => {
    if (b === 0 && ap === 0) return 0;
    const h = deg(Math.atan2(b, ap));
    return h >= 0 ? h : h + 360;
  };
  const h1p = hAngle(b1, a1p);
  const h2p = hAngle(b2, a2p);

  const dLp = L2 - L1;
  const dCp = C2p - C1p;

  let dhp = 0;
  if (C1p * C2p !== 0) {
    const diff = h2p - h1p;
    if (Math.abs(diff) <= 180) dhp = diff;
    else if (diff > 180) dhp = diff - 360;
    else dhp = diff + 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dhp / 2));

  const Lbarp = (L1 + L2) / 2;
  const Cbarp = (C1p + C2p) / 2;

  let hbarp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hbarp = (h1p + h2p) / 2;
    else if (h1p + h2p < 360) hbarp = (h1p + h2p + 360) / 2;
    else hbarp = (h1p + h2p - 360) / 2;
  }

  const T =
    1 -
    0.17 * Math.cos(rad(hbarp - 30)) +
    0.24 * Math.cos(rad(2 * hbarp)) +
    0.32 * Math.cos(rad(3 * hbarp + 6)) -
    0.20 * Math.cos(rad(4 * hbarp - 63));

  const dTheta = 30 * Math.exp(-Math.pow((hbarp - 275) / 25, 2));
  const Cbarp7 = Math.pow(Cbarp, 7);
  const RC = 2 * Math.sqrt(Cbarp7 / (Cbarp7 + Math.pow(25, 7)));
  const L50 = Math.pow(Lbarp - 50, 2);
  const SL = 1 + (0.015 * L50) / Math.sqrt(20 + L50);
  const SC = 1 + 0.045 * Cbarp;
  const SH = 1 + 0.015 * Cbarp * T;
  const RT = -Math.sin(rad(2 * dTheta)) * RC;

  return Math.sqrt(
    Math.pow(dLp / SL, 2) +
      Math.pow(dCp / SC, 2) +
      Math.pow(dHp / SH, 2) +
      RT * (dCp / SC) * (dHp / SH)
  );
}

/**
 * Convert perceptual Delta E into a 0..100 color-matching game score.
 */
export function matchScoreFromDeltaE(dE, maxDelta = 45) {
  const clamped = Math.max(0, Math.min(maxDelta, dE));
  return Math.round((1 - clamped / maxDelta) * 100);
}
