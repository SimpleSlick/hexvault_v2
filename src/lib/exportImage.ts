type Palettes = { name: string; color: string[] };

export const IMAGE_TEMPLATES = [
  { id: "capsule", label: "Capsule" },
  { id: "panels", label: "Panels" },
  { id: "strips", label: "Strips" },
  { id: "swap", label: "Swap" },
  { id: "triangle", label: "Triangle" },
  { id: "grid", label: "Grid" },
  { id: "mosaic", label: "Mosaic" },
] as const;

const SIZES: Record<ImageTemplate, [number, number]> = {
  capsule: [1000, 1350],
  panels: [1000, 1080],
  strips: [1600, 900],
  swap: [1080, 1080],
  triangle: [1080, 1350],
  grid: [1080, 1350],
  mosaic: [1080, 1350],
};

export type ImageTemplate = (typeof IMAGE_TEMPLATES)[number]["id"];

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114;
};

const contrast = (a: string, b: string) =>
  Math.abs(luminance(a) - luminance(b));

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
};

export async function downloadImage(p: Palettes, template: ImageTemplate) {
  await Promise.all([
    document.fonts.load("700 64px 'Space Grotesk'"),
    document.fonts.load("800 52px Orbitron"),
    document.fonts.load("900 44px 'Roboto Slab'"),
  ]);
  const canvas = document.createElement("canvas");
  const [width, height] = SIZES[template];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  draw[template](ctx, p, width, height);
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
