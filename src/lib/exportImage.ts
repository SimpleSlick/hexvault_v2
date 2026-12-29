type Palettes = { name: string; color: string[] };

export const IMAGE_TEMPLATES = [
  { id: "capsule", label: "Capsule" },
  { id: "panels", label: "Panels" },
  { id: "strips", label: "Strips" },
  { id: "swap", label: "Swap" },
  { id: "triangle", label: "Triangle" },
  { id: "grid", label: "Grid" },
  { id: "mosaic", label: "Mosaic" },
  { id: "glow", label: "Glow" },
  { id: "shards", label: "Shards" },
  { id: "gradientCards", label: "GradientCards" },
  { id: "editorial_gradient", label: "Editorial Gradient" },
  { id: "steppedBands", label: "bands" },
  { id: "horizonGrid", label: "Horizon" },
  { id: "aroundGlow", label: "Around Glow" },
] as const;

const SIZES: Record<ImageTemplate, [number, number]> = {
  capsule: [1000, 1350],
  panels: [1000, 1080],
  strips: [1600, 900],
  swap: [1080, 1080],
  triangle: [1080, 1350],
  grid: [1080, 1350],
  mosaic: [1080, 1350],
  glow: [900, 1600],
  shards: [900, 1350],
  gradientCards: [900, 1200],
  editorial_gradient: [1000, 1350],
  steppedBands: [1080, 1350],
  horizonGrid: [1080, 1350],
  aroundGlow: [1080, 1350],
};

export type ImageTemplate = (typeof IMAGE_TEMPLATES)[number]["id"];

// helper function
const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114;
};

const contrast = (a: string, b: string) =>
  Math.abs(luminance(a) - luminance(b));

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = ((n >> 16) & 255) / 255,
    g = ((n >> 8) & 255) / 255,
    b = (n & 255) / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let hue = 0;
  if (max === r) hue = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) hue = ((b - r) / d + 2) * 60;
  else hue = ((r - g) / d + 4) * 60;
  return [hue, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const seg: [number, number, number][] = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ];
  const [r, g, b] = seg[Math.floor(h / 60) % 6];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

function oppositeTextColor(color: string, palette: string[]): string {
  const [h, s, l] = hexToHsl(color);
  // opposite hue, opposite lightness, keep saturation readable
  const target = hslToRgb(
    (h + 180) % 360,
    Math.max(s, 0.35),
    l > 0.5 ? 0.22 : 0.85,
  );
  let best = palette[0];
  let bestDist = Infinity;
  palette.forEach((c) => {
    if (c === color) return;
    const n = parseInt(c.replace("#", ""), 16);
    const d = ((n >> 16) & 255) - target[0];
    const dist =
      d * d +
      (((n >> 8) & 255) - target[1]) ** 2 +
      ((n & 255) - target[2]) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  });
  return best;
}

function smartTextColor(
  card: string,
  previous: string,
  palette: string[],
): string {
  const lum = (c: string) => {
    const v = luminance(c);
    const normalized = v > 1 ? v / 255 : v;
    return Math.pow(normalized, 2.2);
  };
  const contrast = (a: string, b: string) => {
    const la = lum(a),
      lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };

  // priority 1: previous card, if readable
  if (contrast(previous, card) >= 3) return previous;

  // priority 2: best contrast from palette only
  let best = previous;
  let bestRatio = 0;
  palette.forEach((c) => {
    if (c === card) return;
    const ratio = contrast(c, card);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      best = c;
    }
  });
  return best;
}

function waterMark(
  ctx: CanvasRenderingContext2D,
  bottomColor: string,
  w: number,
  h: number,
  corner: "bottom-right" | "top-right" = "bottom-right",
) {
  const x = w - 56;
  const y = corner === "top-right" ? 64 : h - 52;
  const light = luminance(bottomColor) > 150;

  ctx.save();
  ctx.globalAlpha = light ? 0.35 : 0.25;
  ctx.strokeStyle = light ? "#000000" : "#ffffff";
  ctx.fillStyle = light ? "#000000" : "#ffffff";
  ctx.lineWidth = 3.5;

  const cx = x - 140;
  const r = 17;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const px = cx + r * Math.cos(a);
    const py = y - 8 + r * Math.sin(a);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.font = "700 17px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("H", cx, y - 2);

  ctx.font = "700 27px Inter, Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("HexVault", x, y);
  ctx.restore();
}

function capsule(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const sorted = [...p.color].sort((a, b) => luminance(a) - luminance(b));
  const n = sorted.length;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  [...sorted].reverse().forEach((c, i) => {
    bg.addColorStop(n === 1 ? 0 : i / (n - 1), c);
  });
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // CAPSULES: darkest top -> lightest bottom, overlapping stack
  const cardW = 640;
  const cardH = 196;
  const x = (w - cardW) / 2;
  const top = 248;
  const bottom = 1140;
  // step shrinks if many colors, so stack always fits
  const step = n === 1 ? 0 : Math.min(122, (bottom - top - cardH) / (n - 1));

  sorted.forEach((c, i) => {
    const y = top + i * step;

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, cardH / 2);
    ctx.fill();
    ctx.restore();

    // hex code, top-left inside capsule
    ctx.fillStyle =
      luminance(c) > 185 ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.92)";
    ctx.font = "600 27px Inter, Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(c.toUpperCase(), x + 58, y + 52);
  });

  waterMark(ctx, sorted[0], w, h);
}

function panels(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const sorted = [...p.color].sort((a, b) => luminance(a) - luminance(b));
  const n = sorted.length;

  const bg = ctx.createLinearGradient(0, 0, w, 0);
  [...sorted].reverse().forEach((c, i) => {
    bg.addColorStop(n === 1 ? 0 : i / (n - 1), c);
  });
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cardW = 210;
  const cardH = 620;
  const y = 105;
  const left = 105;
  const right = w - 105;

  const step = n === 1 ? 0 : (right - left - cardW) / (n - 1);

  sorted.forEach((c, i) => {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.30)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 8;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(left + i * step, y, cardW, cardH, 36);
    ctx.fill();
    ctx.restore();
  });

  const r = 62;
  const cy = 925;
  sorted.forEach((c, i) => {
    const cx =
      n === 1 ? w / 2 : left + r + (i * (right - left - r * 2)) / (n - 1);

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.30)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle =
      luminance(c) > 185 ? "rgba(0,0,0,0.60)" : "rgba(255,255,255,0.92)";
    ctx.font = "600 20px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(c.toUpperCase(), cx, cy + 7);
  });

  waterMark(ctx, sorted[0], w, h);
}

function strips(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const stripW = w / p.color.length;

  // original order
  p.color.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * stripW, 0, stripW + 1, h);

    ctx.fillStyle =
      luminance(c) > 150 ? "rgba(0,0,0,0.75)" : "rgba(255,255,255,0.95)";
    ctx.font = "600 30px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(c.toUpperCase(), i * stripW + stripW / 2, h - 48);
  });

  waterMark(ctx, p.color[p.color.length - 1], w, h, "top-right");
}

function bestCycle(colors: string[]): string[] {
  if (colors.length <= 2) return colors;
  let best = colors;
  let bestScore = -1;

  const permute = (rest: string[], cur: string[]) => {
    if (!rest.length) {
      const score = Math.min(
        ...cur.map((c, i) => contrast(c, cur[(i + 1) % cur.length])),
      );
      if (score > bestScore) {
        bestScore = score;
        best = cur;
      }
      return;
    }
    rest.forEach((c, i) =>
      permute([...rest.slice(0, i), ...rest.slice(i + 1)], [...cur, c]),
    );
  };

  // fix first color, only permute rest (rotations are same cycle)
  permute(colors.slice(1), [colors[0]]);
  return best;
}

function swap(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const bands = bestCycle(p.color);
  const n = bands.length;
  const bandH = h / n;

  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, i * bandH, w, bandH + 1);

    const textColor = bands[(i - 1 + n) % n];
    const glass = contrast(textColor, c) < 70;
    const light = luminance(c) > 150;
    const fontSize = Math.min(92, bandH * 0.42);
    const tx = w / 2;
    const ty = i * bandH + bandH / 2 + fontSize * 0.36;

    ctx.font = "800 " + fontSize + "px Inter, Arial, sans-serif";
    ctx.textAlign = "center";

    if (glass) {
      ctx.save();
      ctx.shadowColor = light ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = light ? "rgba(17,17,17,0.42)" : "rgba(250,250,250,0.45)";
      ctx.fillText(c.toUpperCase(), tx, ty);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = light ? "rgba(255,255,255,0.70)" : "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeText(c.toUpperCase(), tx, ty);
      ctx.restore();
    } else {
      ctx.fillStyle = textColor;
      ctx.fillText(c.toUpperCase(), tx, ty);
    }
  });

  return waterMark(ctx, bands[n - 1], w, h);
}

function triangle(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const sorted = [...p.color].sort((a, b) => luminance(a) - luminance(b));
  const n = sorted.length;
  const layerH = h / n;
  const offset = layerH * 0.55; // how steep the diagonal is

  // boundary i sits between band i-1 and i, direction flips each time
  const boundary = (i: number) => {
    if (i === 0) return { left: 0, right: 0 };
    if (i === n) return { left: h, right: h };
    const y = i * layerH;
    return i % 2 === 1
      ? { left: y - offset, right: y + offset } // slopes down
      : { left: y + offset, right: y - offset }; // slopes up
  };

  sorted.forEach((c, i) => {
    const top = boundary(i);
    const bottom = boundary(i + 1);

    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, top.left);
    ctx.lineTo(w, top.right);
    ctx.lineTo(w, bottom.right);
    ctx.lineTo(0, bottom.left);
    ctx.closePath();
    ctx.fill();

    const tx = i % 2 === 0 ? w * 0.62 : w * 0.3;
    const ty = i * layerH + layerH / 2;

    ctx.fillStyle = luminance(c) > 150 ? "#111111" : "#FAFAFA";
    ctx.font = "700 64px 'Space Grotesk', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(c.toUpperCase(), tx, ty + 22);
  });

  waterMark(ctx, sorted[n - 1], w, h);
}

function grid(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const bands = bestCycle(p.color);
  const n = bands.length;
  const rows = Math.ceil(n / 2);
  const cellH = h / rows;
  const shift = cellH * 0.09; // disproportion amount

  // cell position in anticlockwise
  const cells: { x: number; y: number; cw: number; ch: number }[] = [];
  for (let block = 0; block * 4 < n; block++) {
    const top = block * 2 * cellH;
    const order = [
      { x: 0, y: top, cw: w / 2, ch: cellH + shift }, // top-left, taller
      { x: 0, y: top + cellH + shift, cw: w / 2, ch: cellH - shift }, // bottom-left
      { x: w / 2, y: top + cellH - shift, cw: w / 2, ch: cellH + shift }, // bottom-right, taller
      { x: w / 2, y: top, cw: w / 2, ch: cellH - shift }, // top-right
    ];
    cells.push(...order);
  }

  // odd number of palettes -> full width
  if (n % 2 === 1)
    cells[n - 1] = { x: 0, y: (rows - 1) * cellH, cw: w, ch: cellH };

  bands.forEach((c, i) => {
    const { x, y, cw, ch } = cells[i];
    ctx.fillStyle = c;
    ctx.fillRect(x, y, cw + 1, ch + 1);

    // text of previous color -> anticlockwise direction
    let textColor = bands[(i - 1 + n) % n];
    if (contrast(textColor, c) < 70) {
      textColor = luminance(c) > 150 ? "#111111" : "#FAFAFA";
    }

    ctx.save();
    ctx.translate(x + 78, y + ch / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = textColor;
    ctx.font = "800 52px Orbitron, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(c.toUpperCase(), 0, 20);
    ctx.restore();
  });

  waterMark(ctx, bands[n - 1], w, h);
}

function mosaic(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const sorted = [...p.color].sort((a, b) => luminance(a) - luminance(b));
  const n = sorted.length;
  const darkest = sorted[0];
  const lightest = sorted[n - 1];

  // pair lightest<->darkest, text swapped; odd middle handled alone
  type Card = { c: string; text: string };
  const pairs: Card[][] = [];
  for (let i = 0; i < Math.floor(n / 2); i++) {
    const light = sorted[n - 1 - i];
    const dark = sorted[i];
    pairs.push([
      { c: light, text: dark },
      { c: dark, text: light },
    ]);
  }
  if (n % 2 === 1) {
    const mid = sorted[Math.floor(n / 2)];
    pairs.push([{ c: mid, text: luminance(mid) > 150 ? darkest : lightest }]);
  }

  // random pair order + random flip inside pair, pair stays together
  pairs.sort(() => Math.random() - 0.5);
  const cards = pairs.flatMap((pair) =>
    Math.random() < 0.5 ? pair : [...pair].reverse(),
  );

  // slots: 3 columns, staggered heights
  const pad = 36;
  const gap = 24;
  const bottomPad = 96; // watermark space
  const cols = 3;
  const rows = Math.ceil(n / cols);
  const colW = (w - pad * 2 - gap * (cols - 1)) / cols;
  const availH = h - pad - bottomPad;

  const slotAt = (col: number, row: number) => {
    const weights = Array.from({ length: rows }, (_, r) =>
      (r + col) % 2 === 0 ? 1.3 : 0.85,
    );
    const total = weights.reduce((a, b) => a + b, 0);
    const heights = weights.map(
      (wt) => ((availH - gap * (rows - 1)) * wt) / total,
    );
    const y = pad + heights.slice(0, row).reduce((a, b) => a + b + gap, 0);
    return { x: pad + col * (colW + gap), y, cw: colW, ch: heights[row] };
  };

  // snake path: consecutive slots are neighbours
  const path: { col: number; row: number }[] = [];
  for (let row = 0; row < rows; row++) {
    const order = row % 2 === 0 ? [0, 1, 2] : [2, 1, 0];
    order.forEach((col) => {
      if (row * cols + col < n) path.push({ col, row });
    });
  }

  ctx.fillStyle = "#FAFAF7";
  ctx.fillRect(0, 0, w, h);

  cards.forEach((card, i) => {
    const { x, y, cw, ch } = slotAt(path[i].col, path[i].row);

    ctx.fillStyle = card.c;
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, 48);
    ctx.fill();

    const glass = contrast(card.text, card.c) < 70;
    const light = luminance(card.c) > 150;
    const atBottom = Math.random() < 0.35;
    const ty = atBottom ? y + ch - 52 : y + 84;

    ctx.save();
    ctx.font = "900 44px 'Roboto Slab', Georgia, serif";
    ctx.textAlign = "center";
    if (glass) {
      ctx.shadowColor = light ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = light ? "rgba(17,17,17,0.42)" : "rgba(250,250,250,0.45)";
      ctx.fillText(card.c.toUpperCase(), x + cw / 2, ty);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = light ? "rgba(255,255,255,0.70)" : "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeText(card.c.toUpperCase(), x + cw / 2, ty);
    } else {
      ctx.fillStyle = card.text;
      ctx.fillText(card.c.toUpperCase(), x + cw / 2, ty);
    }
    ctx.restore();
  });

  waterMark(ctx, "#FFFFFF", w, h);
}

function glow(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const sorted = [...p.color].sort((a, b) => luminance(a) - luminance(b));
  const n = sorted.length;

  ctx.fillStyle = "#0a141c";
  ctx.fillRect(0, 0, w, h);

  // title
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 68px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(p.name, w / 2, 360);

  // circle geometry, works past 15
  const pillX = 70;
  const pillW = w - 140;
  const innerW = pillW - 56;
  const step = innerW / (n + 0.9);
  const r = Math.min(150, step * 0.95);
  const startX = w / 2 - ((n - 1) * step) / 2;
  const cy = 600;
  const centers = sorted.map((_, i) => startX + i * step);
  const pillH = r * 2 + 56;

  // glow behind shape 1: circles glass
  centers.forEach((cx, i) => {
    const g = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 2.4);
    g.addColorStop(0, sorted[i] + "66");
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);
  });

  // glass pill
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pillX, cy - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();

  // circles clipped inside capsule
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pillX, cy - pillH / 2, pillW, pillH, pillH / 2);
  ctx.clip();
  centers.forEach((cx, i) => {
    ctx.fillStyle = sorted[i];
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.beginPath();
  ctx.roundRect(pillX, cy - pillH / 2, pillW, pillH, pillH / 2);
  ctx.stroke();

  // hex slots: own spread, wrap after 8 per row
  const hexRows = Math.ceil(n / 8);
  const perRow = Math.ceil(n / hexRows);
  const hexY = cy + pillH / 2 + 52;
  const hexH = hexRows * 68 + 24;
  const hexX = pillX + 30;
  const hexW = pillW - 60;
  const slotW = hexW / perRow;
  const hexPos = sorted.map((_, i) => ({
    x: hexX + slotW * ((i % perRow) + 0.5),
    y: hexY + 12 + Math.floor(i / perRow) * 68 + 34,
  }));

  // glow behind shape 2: hex glass
  hexPos.forEach((pos, i) => {
    const g = ctx.createRadialGradient(pos.x, pos.y, 5, pos.x, pos.y, 150);
    g.addColorStop(0, sorted[i] + "40");
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(pos.x - 150, pos.y - 150, 300, 300);
  });

  // hex glass, inner glow clipped
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(hexX, hexY, hexW, hexH, Math.min(hexH / 2, 46));
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fillRect(hexX, hexY, hexW, hexH);
  hexPos.forEach((pos, i) => {
    const g = ctx.createRadialGradient(pos.x, pos.y, 5, pos.x, pos.y, 200);
    g.addColorStop(0, sorted[i] + "80");
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(hexX, hexY, hexW, hexH);
  });
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.beginPath();
  ctx.roundRect(hexX, hexY, hexW, hexH, Math.min(hexH / 2, 46));
  ctx.stroke();

  // glass text
  ctx.save();
  ctx.filter = "blur(0.6px)";
  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.shadowColor = "rgba(255,255,255,0.35)";
  ctx.shadowBlur = 8;
  ctx.font = "500 " + Math.min(26, slotW / 4.4) + "px Inter, Arial, sans-serif";
  hexPos.forEach((pos, i) => {
    ctx.fillText(sorted[i].replace("#", "").toUpperCase(), pos.x, pos.y + 9);
  });
  ctx.restore();

  // glow behind shape 3: gradient bar
  const barY = hexY + hexH + 56;
  const barH = 84;
  sorted.forEach((c, i) => {
    const bx = hexX + (hexW * (i + 0.5)) / n;
    const g = ctx.createRadialGradient(
      bx,
      barY + barH / 2,
      5,
      bx,
      barY + barH / 2,
      170,
    );
    g.addColorStop(0, c + "59");
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(bx - 170, barY - 130, 340, barH + 260);
  });

  const grad = ctx.createLinearGradient(hexX, 0, hexX + hexW, 0);
  sorted.forEach((c, i) => grad.addColorStop(n === 1 ? 0 : i / (n - 1), c));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(hexX, barY, hexW, barH, barH / 2);
  ctx.fill();

  waterMark(ctx, "#000000", w, h);
}

function shards(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  type Pt = [number, number];
  const colors = p.color;
  const rows = Math.ceil(colors.length / 2);

  ctx.fillStyle = "#FDFBF8";
  ctx.fillRect(0, 0, w, h);

  const margin = 28; // image border
  const gap = 12; // space between shapes
  const x0 = margin,
    y0 = margin;
  const areaW = w - margin * 2;
  const areaH = h - margin - 96; // room for watermark
  const x1 = x0 + areaW;
  const rowH = areaH / rows;
  const tilt = Math.min(areaW * 0.24, rowH * 0.35);
  const lean = 0.44;
  const radius = Math.min(60, rowH * 0.16);
  const serif = "'Playfair Display', Georgia, serif";

  const NAMES: [string, string][] = [
    ["#A17955", "Earth Clay"],
    ["#F5E6CD", "Warm Sand"],
    ["#28495D", "Deep Slate Blue"],
    ["#B43D1B", "Terracotta"],
    ["#25344F", "Midnight Navy"],
    ["#0E6873", "Deep Teal"],
    ["#ACC291", "Sage Green"],
    ["#CBAF2B", "Antique Gold"],
    ["#D5B893", "Desert Tan"],
    ["#111111", "Ink Black"],
    ["#FAFAFA", "Soft White"],
    ["#808080", "Stone Grey"],
    ["#C62828", "Crimson"],
    ["#E8722A", "Burnt Orange"],
    ["#F4C542", "Marigold"],
    ["#2E7D32", "Forest Green"],
    ["#6B7B3A", "Olive"],
    ["#A8DADC", "Mist Blue"],
    ["#1E5AA8", "Royal Blue"],
    ["#5B3A8E", "Deep Violet"],
    ["#B7A6D9", "Lavender"],
    ["#7A1F3D", "Mulberry"],
    ["#E8A0B0", "Dusty Rose"],
    ["#5C4033", "Walnut Brown"],
  ];
  const nameOf = (hex: string) => {
    const c = rgb(hex);
    const dist = (other: string) =>
      rgb(other).reduce((sum, v, i) => sum + (v - c[i]) ** 2, 0);
    return NAMES.reduce((a, b) => (dist(b[0]) < dist(a[0]) ? b : a))[1];
  };

  // first readable palette color, else cream/ink
  const textColor = (bg: string) =>
    colors.find((c) => contrast(bg, c) >= 90) ??
    (luminance(bg) > 150 ? "#1F1F1F" : "#FAF7F2");

  const roundedPoly = (pts: Pt[], color: string) => {
    ctx.beginPath();
    pts.forEach((pt, i) => {
      const trim = (b: Pt): Pt => {
        const len = Math.hypot(b[0] - pt[0], b[1] - pt[1]);
        const t = Math.min(radius, len / 2) / len;
        return [pt[0] + (b[0] - pt[0]) * t, pt[1] + (b[1] - pt[1]) * t];
      };
      const p1 = trim(pts[(i + pts.length - 1) % pts.length]);
      const p2 = trim(pts[(i + 1) % pts.length]);
      if (i === 0) ctx.moveTo(p1[0], p1[1]);
      else ctx.lineTo(p1[0], p1[1]);
      ctx.quadraticCurveTo(pt[0], pt[1], p2[0], p2[1]);
    });
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  // left and right edges of a shape at height y
  const spanAt = (pts: Pt[], y: number): Pt => {
    const xs: number[] = [];
    pts.forEach(([ax, ay], i) => {
      const [bx, by] = pts[(i + 1) % pts.length];
      if (ay !== by && y >= Math.min(ay, by) && y <= Math.max(ay, by)) {
        xs.push(ax + ((bx - ax) * (y - ay)) / (by - ay));
      }
    });
    return [Math.min(...xs), Math.max(...xs)];
  };

  const label = (pts: Pt[], color: string, x: number, y: number) => {
    const name = nameOf(color);
    let size = Math.min(58, rowH * 0.11);
    const [lo, hi] = spanAt(pts, y);
    const maxW = 2 * Math.min(x - lo, hi - x) - 40;
    ctx.font = `400 ${size}px ${serif}`;
    size *= Math.min(1, maxW / ctx.measureText(name).width);

    ctx.fillStyle = textColor(color);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `400 ${size}px ${serif}`;
    ctx.fillText(name, x, y);
    ctx.font = `600 ${size * 0.38}px Inter, Arial, sans-serif`;
    ctx.fillText(color.toUpperCase(), x, y + size * 0.82);
  };

  const leaf = (cx: number, cy: number, s: number, color: string) => {
    const pts: Pt[] = [
      [0, -50],
      [12, -26],
      [26, -34],
      [22, -8],
      [44, -22],
      [40, -6],
      [52, -2],
      [28, 16],
      [32, 28],
      [4, 24],
      [0, 30],
      [-4, 24],
      [-32, 28],
      [-28, 16],
      [-52, -2],
      [-40, -6],
      [-44, -22],
      [-22, -8],
      [-26, -34],
      [-12, -26],
    ];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.6);
    ctx.scale(s / 100, s / 100);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.moveTo(0, 30);
    ctx.lineTo(-4, 52);
    ctx.stroke();
    ctx.restore();
  };

  // horizontal boundary i: y = a + m * (x - x0)
  const edge = (i: number) => {
    const inner = i > 0 && i < rows;
    return {
      a: y0 + i * rowH + (inner ? tilt / 2 : 0),
      m: inner ? -tilt / areaW : 0,
    };
  };
  const yOn = (a: number, m: number, x: number) => a + m * (x - x0);

  ctx.save();
  for (let row = 0; row < rows; row++) {
    const t = edge(row),
      b = edge(row + 1);
    const tA = t.a + (row > 0 ? gap / 2 : 0);
    const bA = b.a - (row < rows - 1 ? gap / 2 : 0);
    const i = row * 2;
    const even = row % 2 === 0;

    // label at fraction fx across, k down the shape
    const place = (pts: Pt[], color: string, fx: number, k: number) => {
      const x = x0 + areaW * fx;
      const top = yOn(tA, t.m, x);
      label(pts, color, x, top + (yOn(bA, b.m, x) - top) * k);
    };

    // odd color count: last color takes the full row
    if (i + 1 >= colors.length) {
      const full: Pt[] = [
        [x0, tA],
        [x1, yOn(tA, t.m, x1)],
        [x1, yOn(bA, b.m, x1)],
        [x0, yOn(bA, b.m, x0)],
      ];
      roundedPoly(full, colors[i]);
      place(full, colors[i], 0.5, 0.55);
      break;
    }

    const xm = x0 + areaW * (even ? 0.34 : 0.63);
    const ym = y0 + (row + 0.5) * rowH;
    // where the diagonal (shifted by dx) meets a boundary
    const cut = (a: number, m: number, dx: number): Pt => {
      const x = (xm + dx - lean * (a - m * x0 - ym)) / (1 + lean * m);
      return [x, yOn(a, m, x)];
    };

    const left: Pt[] = [
      [x0, tA],
      cut(tA, t.m, -gap / 2),
      cut(bA, b.m, -gap / 2),
      [x0, yOn(bA, b.m, x0)],
    ];
    const right: Pt[] = [
      cut(tA, t.m, gap / 2),
      [x1, yOn(tA, t.m, x1)],
      [x1, yOn(bA, b.m, x1)],
      cut(bA, b.m, gap / 2),
    ];

    roundedPoly(left, colors[i]);
    roundedPoly(right, colors[i + 1]);
    place(left, colors[i], even ? 0.22 : 0.28, even ? 0.2 : 0.5);
    place(right, colors[i + 1], even ? 0.71 : 0.77, even ? 0.45 : 0.76);

    if (row === 0) {
      leaf(
        x0 + areaW * 0.41,
        y0 + rowH * 0.76,
        Math.min(areaW * 0.18, rowH * 0.25),
        colors[0],
      );
    }
  }
  ctx.restore();

  waterMark(ctx, "#FFFFFF", w, h);
}

function gradientCards(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const colors = p.color;
  const n = colors.length;
  const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));

  // top 50%: dark -> light gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h / 2);
  sorted.forEach((c, i) => grad.addColorStop(n === 1 ? 0 : i / (n - 1), c));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h / 2);

  ctx.fillStyle = sorted[n - 1];
  ctx.font = "700 54px Inter, Arial, sans-serif";
  ctx.textAlign = "left";

  // bottom 50%: 2 rows, snake order
  const top = h / 2;
  const areaH = h - top;
  const cols = Math.ceil(n / 2);
  const cellW = w / cols;
  const cellH = areaH / 2;

  type Cell = { x: number; y: number; cw: number; ch: number };
  const cells: Cell[] = [];

  if (n === 1) {
    cells.push({ x: 0, y: top, cw: w, ch: areaH });
  } else if (n % 2 === 0) {
    // top row right -> left
    for (let col = cols - 1; col >= 0; col--)
      cells.push({ x: col * cellW, y: top, cw: cellW, ch: cellH });
    // bottom row left -> right
    for (let col = 0; col < cols; col++)
      cells.push({ x: col * cellW, y: top + cellH, cw: cellW, ch: cellH });
  } else {
    // odd: top row right -> left, stopping before left column
    for (let col = cols - 1; col >= 1; col--)
      cells.push({ x: col * cellW, y: top, cw: cellW, ch: cellH });
    // left column merged tall (snake turn)
    cells.push({ x: 0, y: top, cw: cellW, ch: areaH });
    // bottom row left -> right, after merged column
    for (let col = 1; col < cols; col++)
      cells.push({ x: col * cellW, y: top + cellH, cw: cellW, ch: cellH });
  }

  colors.forEach((color, i) => {
    const cell = cells[i];
    ctx.fillStyle = color;
    ctx.fillRect(cell.x, cell.y, cell.cw, cell.ch);

    // text = previous card in snake order, first wraps to last
    const textColor = smartTextColor(color, colors[(i - 1 + n) % n], colors);
    ctx.fillStyle = textColor;
    ctx.textAlign = "left";
    const size = Math.min(44, (cell.cw - 48) / 4.4, cell.ch / 3.2);
    ctx.font = "700 " + size + "px Inter, Arial, sans-serif";
    ctx.fillText(color.toUpperCase(), cell.x + 28, cell.y + 28 + size);
    ctx.globalAlpha = 0.75;
    ctx.font = "500 " + size * 0.55 + "px Inter, Arial, sans-serif";
    ctx.fillText(
      String(i + 1).padStart(2, "0"),
      cell.x + 28,
      cell.y + 28 + size * 1.7,
    );
    ctx.globalAlpha = 1;
  });

  waterMark(ctx, "#FFFFFF", w, h);
}

function editorial_gradient(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const colors = p.color;
  const n = colors.length;
  const desc = [...colors].sort((a, b) => luminance(b) - luminance(a)); // light -> dark
  const asec = [...desc].reverse();

  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, w, h);

  const margin = 64;
  const gap = 26;
  const contentW = w - margin * 2;
  const contentH = h - margin * 2;
  const leftW = contentW * 0.54;
  const rightX = margin + leftW + gap;
  const rightW = contentW - leftW - gap;

  const shadow = () => {
    ctx.shadowColor = "rgb(0, 0, 0, 0.26)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
  };

  const noShadow = () => {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  };

  // left with gradient panel
  shadow();
  ctx.fillStyle = asec[Math.floor(n / 2)];
  ctx.fillRect(margin, margin, leftW, contentH);
  noShadow();

  ctx.save();
  ctx.beginPath();
  ctx.rect(margin, margin, leftW, contentH);
  ctx.clip();

  const blob = (color: string, cx: number, cy: number, r: number) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + "00");
    ctx.fillStyle = g;
    ctx.fillRect(margin, margin, leftW, contentH);
  };

  const base = ctx.createLinearGradient(0, margin, 0, margin + contentH);
  base.addColorStop(0, asec[Math.min(1, n - 1)]);
  base.addColorStop(0.55, asec[Math.floor(n / 2)]);
  base.addColorStop(1, desc[0]);
  ctx.fillStyle = base;
  ctx.fillRect(margin, margin, leftW, contentH);

  const anchors = [
    [0.05, 0.06], // darkest top-left
    [0.95, 0.18],
    [0.15, 0.38],
    [0.9, 0.55],
    [0.2, 0.72],
    [0.85, 0.85],
    [0.5, 1.02], // lightest bottom
  ];
  asec.forEach((color, i) => {
    const t = n === 1 ? 1 : i / (n - 1);
    const anchor =
      i === 0
        ? anchors[0]
        : i === n - 1
          ? anchors[anchors.length - 1]
          : anchors[1 + ((i - 1) % (anchors.length - 2))];
    const cx = margin + leftW * anchor[0];
    const cy = margin + contentH * (i === 0 || i === n - 1 ? anchor[1] : t);
    blob(color, cx, cy, leftW * 1.05);
  });
  ctx.restore();

  ctx.fillStyle = smartTextColor(desc[0], asec[0], colors);
  ctx.font = "300 30px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.fillText(
    p.name.toUpperCase(),
    margin + leftW / 2,
    margin + contentH - 34,
  );

  const cardGap = n > 6 ? 12 : 20;
  const cardH = (contentH - cardGap * (n - 1)) / n;

  desc.forEach((color, i) => {
    const y = margin + i * (cardH + cardGap);
    shadow();
    ctx.fillStyle = color;
    ctx.fillRect(rightX, y, rightW, cardH);
    noShadow();

    const textColor = smartTextColor(color, desc[(i + 1) % n], colors);
    ctx.fillStyle = textColor;
    ctx.textAlign = "left";
    const size = Math.max(13, Math.min(22, cardH * 0.14));
    ctx.font = "300 " + size + "px Georgia, 'Times New Roman', serif";
    ctx.fillText(
      String(i + 1).padStart(2, "0"),
      rightX + 20,
      y + cardH - 20 - size * 1.35,
    );
    ctx.globalAlpha = 0.85;
    ctx.font = "300 " + size * 0.9 + "px Georgia, 'Times New Roman', serif";
    ctx.fillText(color.toUpperCase(), rightX + 20, y + cardH - 20);
    ctx.globalAlpha = 1;
  });

  waterMark(ctx, "#111111", w, h);
}

function steppedBands(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const colors = p.color;
  const n = colors.length;

  // true relative luminance (0-1) and WCAG contrast ratio
  const relLum = (hex: string) => {
    const [r, g, b] = rgb(hex).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => {
    const [hi, lo] = [relLum(a), relLum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const isLight = (c: string) => relLum(c) > 0.18;
  const mixed = colors.some(isLight) && !colors.every(isLight);

  // mixed: best opposite-tone palette color. otherwise null = glass
  const partner = (bg: string): string | null => {
    if (!mixed) return null;
    const pool = colors.filter((c) => isLight(c) !== isLight(bg));
    const best = pool.reduce((a, b) => (ratio(bg, b) > ratio(bg, a) ? b : a));
    return ratio(bg, best) >= 3 ? best : null;
  };

  const write = (
    text: string,
    x: number,
    y: number,
    bg: string,
    big: boolean,
  ) => {
    const solid = partner(bg);
    ctx.save();
    if (solid) {
      ctx.fillStyle = solid;
      ctx.fillText(text, x, y);
    } else {
      const dark = isLight(bg); // light card gets dark glass
      const tone = dark ? "17,17,17" : "255,255,255";
      ctx.shadowColor = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.40)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = `rgba(${tone},${big ? 0.56 : 0.8})`;
      ctx.fillText(text, x, y);
      if (big) {
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = `rgba(${tone},0.75)`;
        ctx.lineWidth = 1.5;
        ctx.strokeText(text, x, y);
      }
    }
    ctx.restore();
  };

  const headerH = 100;
  const bandH = (h - headerH) / n;
  const step = Math.min(18, bandH * 0.08);
  const patterns = [
    [0, -1, -2, -1, 0, -1],
    [0, 1, 0, -1, 0, 1],
  ];

  // each band is painted over the previous one with a stepped top edge
  colors.forEach((color, i) => {
    ctx.fillStyle = color;
    if (i === 0) {
      ctx.fillRect(0, 0, w, h);
      return;
    }
    const y = headerH + i * bandH;
    patterns[(i - 1) % 2].forEach((offset, s) => {
      const left = Math.floor((w * s) / 6);
      const top = Math.round(y + offset * step);
      ctx.fillRect(left, top, Math.ceil(w / 6) + 1, h - top);
    });
  });

  const titleSize = Math.min(112, bandH * 0.32);
  const metaSize = Math.min(28, bandH * 0.11);
  const blockH = titleSize + metaSize * 3.3;
  ctx.textAlign = "left";

  colors.forEach((color, i) => {
    const centerY = headerH + i * bandH + bandH / 2;
    const hex = color.toUpperCase();

    ctx.font = `800 ${titleSize}px Sniglet, 'Arial Rounded MT Bold', sans-serif`;
    write(hex, 56, centerY + titleSize * 0.35, color, true);
  });

  ctx.font = "400 26px Silkscreen, 'Courier New', monospace";
  write(p.name, 56, 66, colors[0], false);

  waterMark(ctx, colors[0], w, h, "top-right");
}

function horizonGrid(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const colors = p.color;
  const n = colors.length;
  const desc = [...colors].sort((a, b) => luminance(b) - luminance(a));
  const asec = [...desc].reverse();
  const avgLum = colors.reduce((s, c) => s + luminance(c), 0) / n / 255;
  const ink = avgLum > 0.45 ? "rgba(17,17,17,0.9)" : "rgba(255,255,255,0.95)";

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, desc[0]);
  base.addColorStop(0.28, desc[Math.min(1, n - 1)]);
  base.addColorStop(0.52, asec[0]);
  base.addColorStop(0.78, asec[Math.min(1, n - 1)]);
  base.addColorStop(1, desc[Math.floor(n / 2)]);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  desc.forEach((color, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const cx = w * (i % 2 === 0 ? 0.25 : 0.8);
    const cy = h * (0.08 + t * 0.84);
    const r = w * 0.85;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color + "55");
    g.addColorStop(1, color + "00");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });

  ctx.strokeStyle =
    avgLum > 0.45 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.13)";
  ctx.lineWidth = 1;
  const cell = w / 8;
  for (let x = cell; x < w; x += cell) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = cell; y < h; y += cell) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const cols = Math.ceil(n / 4);
  const colW = cols > 2 ? (w - 144) / cols : 320;
  const rowH = 66;
  const startY = h * 0.445;
  ctx.textAlign = "left";
  desc.forEach((color, i) => {
    const col = Math.floor(i / 4);
    const row = i % 4;
    const cx = 96 + col * colW;
    const cy = startY + row * rowH;

    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fillStyle = color + "59";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.font = "600 22px 'Courier New', monospace";
    ctx.fillText(color.toUpperCase(), cx + 48, cy + 8);
  });

  // title: liquid glass
  const words = p.name.trim().split(/\s+/);
  let size = 150;
  ctx.font = "500 " + size + "px Arial, sans-serif";
  const widest = Math.max(...words.map((word) => ctx.measureText(word).width));
  if (widest > w - 144) size = Math.floor(size * ((w - 144) / widest));
  const titleTop = startY + 4 * rowH + 28;
  const maxTitleH = h - 90 - titleTop;
  if (size * 1.05 * words.length > maxTitleH)
    size = Math.floor(maxTitleH / (1.05 * words.length));
  const lineH = size * 1.05;

  const snapshot = document.createElement("canvas");
  snapshot.width = w;
  snapshot.height = h;
  snapshot.getContext("2d")!.drawImage(ctx.canvas, 0, 0);

  ctx.font = "500 " + size + "px Arial, sans-serif";
  ctx.textAlign = "left";
  words.forEach((word, i) => {
    const y = titleTop + lineH * (i + 1);

    const temp = document.createElement("canvas");
    temp.width = w;
    temp.height = h;
    const t = temp.getContext("2d")!;
    t.font = ctx.font;
    t.textAlign = "left";

    t.filter = "blur(18px) saturate(170%) brightness(1.18)";
    t.drawImage(snapshot, 0, 0);
    t.filter = "none";

    t.globalCompositeOperation = "destination-in";
    t.fillStyle = "#ffffff";
    t.fillText(word, 68, y);

    t.globalCompositeOperation = "source-atop";
    const tint = t.createLinearGradient(0, y - size, 0, y);
    tint.addColorStop(0, "rgba(255,255,255,0.38)");
    tint.addColorStop(0.45, "rgba(255,255,255,0.10)");
    tint.addColorStop(1, "rgba(255,255,255,0.22)");
    t.fillStyle = tint;
    t.fillRect(0, y - size, w, size * 1.2);

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 7;
    ctx.drawImage(temp, 0, 0);
    ctx.restore();

    const rim = ctx.createLinearGradient(0, y - size, 0, y);
    rim.addColorStop(0, "rgba(255,255,255,0.95)");
    rim.addColorStop(0.5, "rgba(255,255,255,0.18)");
    rim.addColorStop(1, "rgba(255,255,255,0.65)");
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.3;
    ctx.strokeText(word, 68, y);
  });

  waterMark(ctx, ink, w, h);
}

function aroundGlow(
  ctx: CanvasRenderingContext2D,
  p: Palettes,
  w: number,
  h: number,
) {
  const color = p.color;
  const n = color.length;
  const desc = [...color].sort((a, b) => luminance(b) - luminance(a));
  const asc = [...desc].reverse();
  const lums = color.map((c) => luminance(c) / 255);
  const avgLum = lums.reduce((s, v) => s + v, 0) / n;
  const darkCount = lums.filter((v) => v < 0.5).length;
  const allDark = Math.max(...lums) < 0.35;
  const allLight = Math.min(...lums) > 0.65;
  const darkBg = allDark || (!allLight && darkCount >= n / 2);

  // accent -> most saturated color
  const sat = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return Math.max(r, g, b) - Math.min(r, g, b);
  };

  let accent = [...color].sort((a, b) => sat(b) - sat(a))[0];
  if (allDark) accent = desc[0];
  if (allLight) accent = asc[0];

  const ink = darkBg ? "#FFFFFF" : "#141414";
  const subInk = darkBg ? "rgba(255,255,255,0.65)" : "rgba(20,20,20,0.6)";

  // base
  ctx.fillStyle = darkBg ? asc[0] : desc[0];
  ctx.fillRect(0, 0, w, h);

  // vignette
  const vig = ctx.createRadialGradient(
    w / 2,
    h * 0.45,
    w * 0.2,
    w / 2,
    h * 0.45,
    h * 0.75,
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, darkBg ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.35)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // glow
  const glow = ctx.createRadialGradient(
    0,
    h * 0.45,
    w * 0.2,
    w / 2,
    h * 0.45,
    h * 0.75,
  );
  glow.addColorStop(0, accent + (allDark || allLight ? "CC" : "E6"));
  glow.addColorStop(0.45, accent + "66");
  glow.addColorStop(1, accent + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // soft glow
  const glow2 = ctx.createRadialGradient(w, h * 0.85, 0, w, h * 0.85, w * 0.8);
  glow2.addColorStop(0, accent + "40");
  glow2.addColorStop(1, accent + "00");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, w, h);

  const titleY = h * 0.4;
  ctx.textAlign = "center";
  ctx.fillStyle = subInk;
  ctx.font = "400 24px Arial, sans-serif";

  let size = 118;
  ctx.font = "500 " + size + "px Arial, sans-serif";
  const titleW = ctx.measureText(p.name).width;
  if (titleW > w - 120) size = Math.floor(size * ((w - 120) / titleW));
  ctx.font = "500 " + size + "px Arial, sans-serif";
  const tw = ctx.measureText(p.name).width;
  const tg = ctx.createLinearGradient(w / 2 - tw / 2, 0, w / 2 + tw / 2, 0);
  tg.addColorStop(0, ink);
  tg.addColorStop(0.55, darkBg ? desc[0] : asc[0]);
  tg.addColorStop(1, accent);
  ctx.fillStyle = tg;
  ctx.fillText(p.name, w / 2, titleY);

  ctx.fillStyle = subInk;
  ctx.font = "400 24px Arial, sans-serif";

  // pills
  const pillTop = titleY + 150;
  ctx.textAlign = "center";
  ctx.fillStyle = subInk;
  ctx.font = "400 24px Arial, sans-serif";
  ctx.fillText("Colour Palette", w / 2, pillTop - 36);

  const perRow = 3;
  const gap = 18;
  const pillW = (w - 96 - gap * (perRow - 1)) / perRow;
  const pillH = 92;
  const rowGap = 22;

  color.forEach((color, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, n - row * perRow);
    const col = i % perRow;
    const rowW = inRow * pillW + (inRow - 1) * gap;
    const x = (w - rowW) / 2 + col * (pillW + gap);
    const y = pillTop + row * (pillH + rowGap);

    ctx.beginPath();
    ctx.roundRect(x, y, pillW, pillH, pillH / 2);
    ctx.fillStyle = darkBg
      ? "rgba(255,255,255,0.08)"
      : "rgba(255,255,255,0.38)";
    ctx.fill();
    ctx.strokeStyle = darkBg ? "rgba(255,255,255,0.28)" : "rgba(20,20,20,0.14)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + 52, y + pillH / 2, 29, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = darkBg ? "rgba(255,255,255,0.2)" : "rgba(20,20,20,0.12)";
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.font = "500 25px Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(color.toUpperCase(), x + 98, y + pillH / 2 + 9);
  });

  waterMark(ctx, ink, w, h);
}

const draw: Record<
  ImageTemplate,
  (ctx: CanvasRenderingContext2D, p: Palettes, w: number, h: number) => void
> = {
  capsule,
  panels,
  strips,
  swap,
  triangle,
  grid,
  mosaic,
  glow,
  shards,
  gradientCards,
  editorial_gradient,
  steppedBands,
  horizonGrid,
  aroundGlow,
};

async function renderCanvas(p: Palettes, template: ImageTemplate) {
  await Promise.all([
    document.fonts.load("700 64px 'Space Grotesk'"),
    document.fonts.load("800 52px Orbitron"),
    document.fonts.load("900 44px 'Roboto Slab'"),
    document.fonts.load("800 112px Sniglet"),
    document.fonts.load("400 28px Silkscreen"),
  ]);
  const canvas = document.createElement("canvas");
  const [width, height] = SIZES[template];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw[template](ctx, p, width, height);
  return canvas;
}

export async function imagePreview(p: Palettes, template: ImageTemplate) {
  const canvas = await renderCanvas(p, template);
  if (!canvas) return "";
  // shrink for preview, full res only on download
  const scale = 420 / canvas.width;
  const small = document.createElement("canvas");
  small.width = 420;
  small.height = Math.round(canvas.height * scale);
  small.getContext("2d")!.drawImage(canvas, 0, 0, small.width, small.height);
  return small.toDataURL("image/png");
}

export async function downloadImage(p: Palettes, template: ImageTemplate) {
  const canvas = await renderCanvas(p, template);
  if (!canvas) return;
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
      "-" +
      template +
      ".png";
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");
}
