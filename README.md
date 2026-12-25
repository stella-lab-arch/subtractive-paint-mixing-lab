# Subtractive Paint Mixing & CIE Lab Delta E Lab (JavaScript)

A zero-dependency JavaScript reference library for **Kubelka–Munk subtractive pigment mixing** ($K/S$ absorption-to-scattering ratio blending) and **CIE Lab perceptual color difference** (`CIE76` and full `CIEDE2000`), paired with a structured 10-pigment studio palette JSON dataset.

> Want to test physical subtractive color mixing in a live 3D paint can or solve today's 3-color daily challenge? Play free (no login, no ads) at **[Swirl Paint (`swirlpaintgame.com`)](https://swirlpaintgame.com/)** or use the interactive **[Paint Mixing Recipe Calculator](https://swirlpaintgame.com/color-mixing-calculator)**.

---

## Why Standard RGB Averaging Fails for Paint

If you average Yellow (`#F9D62E`) and Phthalo Blue (`#0B5394`) in RGB space, you get a lifeless gray-olive instead of natural green—because RGB simulates additive light beams on a screen, whereas physical paint works **subtractively** by absorbing wavelengths.

Using Kubelka–Munk $K/S$ blending:

$$
\frac{K}{S}(R) = \frac{(1 - R)^2}{2R}
$$

Each pigment's linear reflectance $R$ is converted to its $K/S$ ratio, blended by pigment weight, and inverted back to reflectance and sRGB—yielding natural greens, rich teals, warm skin undertones, and clean purples.

---

## Quick Start

```js
import { mixPigmentsKM, deltaE2000, matchScoreFromDeltaE } from "./src/paint-mix.js";

const mixed = mixPigmentsKM([
  { hex: "#F9D62E", weight: 3 }, // Cadmium Yellow
  { hex: "#0B5394", weight: 1 }, // Phthalo Blue
]);

console.log(mixed.hex); // Natural subtractive green
const dE = deltaE2000(mixed.hex, "#5D9E42");
console.log({ deltaE2000: dE.toFixed(2), score: matchScoreFromDeltaE(dE) });
```

Run the built-in unit tests (Node.js 18+, zero dependencies):

```bash
npm test
```

---

## Included Dataset & Companion Interactive Guides

- **10-Pigment Palette & Reference Recipes JSON**: [`data/studio-pigments.json`](data/studio-pigments.json)
- **3D Subtractive Paint Mixing Game (Classic 5 / Studio 10 Pigments)**: [swirlpaintgame.com](https://swirlpaintgame.com/)
- **Daily 3-Color 300-Point Challenge (UTC Global Seed)**: [swirlpaintgame.com/daily](https://swirlpaintgame.com/daily)
- **Interactive Paint Mixing Calculator**: [swirlpaintgame.com/color-mixing-calculator](https://swirlpaintgame.com/color-mixing-calculator)
- **Two-Color Paint Blender**: [swirlpaintgame.com/two-color-mixer](https://swirlpaintgame.com/two-color-mixer)
- **RYB vs CMY Subtractive Mixing Guide**: [swirlpaintgame.com/ryb-vs-cmy-color-mixing](https://swirlpaintgame.com/ryb-vs-cmy-color-mixing)
- **Skin Tone & Color Recipe Guides**: [Skin Tone Mixing](https://swirlpaintgame.com/skin-tone-color-mixing) · [Make Teal](https://swirlpaintgame.com/what-colors-make-teal) · [Make Purple](https://swirlpaintgame.com/what-colors-make-purple) · [Make Green](https://swirlpaintgame.com/what-colors-make-green) · [Make Brown](https://swirlpaintgame.com/what-colors-make-brown)
- **Creative Fluid & Spin Art Modes**: [Swirl Art](https://swirlpaintgame.com/swirl-art) · [Spin Art Game](https://swirlpaintgame.com/spin-art-game)

---

## License & Attribution

The JavaScript library, unit tests, and JSON pigment dataset in this repository are released under the **MIT License** ([`LICENSE`](LICENSE)). The hosted web application at `swirlpaintgame.com` is a free, independent fan-made browser game (not affiliated with PaintSwirl).
