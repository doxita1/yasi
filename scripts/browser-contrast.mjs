// Measure against the actual painted panel, including gradients, translucent
// cards and Miku wallpaper. Removing text fill leaves the layout and backgrounds
// intact; sampling each text run uses the exact foreground from Chromium.
export async function panelContrast(page, selector) {
  const panel = page.locator(selector);
  const screenshot = await panel.screenshot({ animations: "disabled", caret: "hide",
    style: `:is(${selector}), :is(${selector}) * { -webkit-text-fill-color: transparent !important; text-shadow: none !important; }
      :is(${selector}) :is(text, tspan) { fill: transparent !important; }`,
  });
  return panel.evaluate(async (root, base64) => {
    const image = new Image();
    image.src = "data:image/png;base64," + base64;
    await image.decode();
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true });
    canvas.width = image.width; canvas.height = image.height;
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const color = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const luminance = rgb => rgb.map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
      .reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0);
    let lowest = 21, label = "", tested = 0, svgTextRuns = 0;
    const panelRect = root.getBoundingClientRect();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const el = node.parentElement;
      if (!node.data.trim() || el.closest("option") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const range = new Range();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter(r => r.width >= 2 && r.height >= 2);
      if (!rects.length) continue;
      const style = getComputedStyle(el), svgText = Boolean(el.closest("svg text"));
      color.clearRect(0, 0, 1, 1);
      color.fillStyle = svgText ? style.fill : style.webkitTextFillColor;
      color.fillRect(0, 0, 1, 1);
      const rgba = color.getImageData(0, 0, 1, 1).data;
      let alpha = rgba[3] / 255 * (svgText ? Number(style.fillOpacity) : 1);
      for (let e = el; e; e = e.parentElement) alpha *= Number(getComputedStyle(e).opacity);
      let sampled = false;
      for (const r of rects) {
        for (const fraction of [.2, .5, .8]) {
          const x = Math.floor(r.left - panelRect.left + r.width * fraction);
          const y = Math.floor(r.top - panelRect.top + r.height * .55);
          if (x < 0 || x >= image.width || y < 0 || y >= image.height) continue;
          sampled = true;
          const i = (y * canvas.width + x) * 4;
          const bg = [...pixels.slice(i, i + 3)];
          const a = luminance(bg), b = luminance(bg.map((v, i) => alpha * rgba[i] + (1 - alpha) * v));
          const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
          if (ratio < lowest) { lowest = ratio; label = node.data.slice(0, 55); }
        }
      }
      if (sampled) {
        tested++;
        if (svgText) svgTextRuns++;
      }
    }
    return { lowest, tested, svgTextRuns, label };
  }, screenshot.toString("base64"));
}
