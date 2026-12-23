type Palettes = { name: string; color: string[] };

export const IMAGE_TEMPLATES = [
  { id: "capsule", label: "Capsule" },
  { id: "panels", label: "Panels" },
  { id: "strips", label: "Strips" },
  { id: "swap", label: "Swap" },
] as const;

const SIZES: Record<ImageTemplate, [number, number]> = {
  capsule: [1000, 1350],
  panels: [1000, 1080],
  strips: [1600, 900],
  swap: [1080, 1080]
};

export type ImageTemplate = (typeof IMAGE_TEMPLATES)[number]["id"];

const W = 1000;
const H = 1350;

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
  w = W,
  h = H,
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

function capsule(ctx: CanvasRenderingContext2D, p: Palettes) {
  const sorted = [...p.color].sort((a, b) => luminance(a) - luminance(b));
  const n = sorted.length;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  [...sorted].reverse().forEach((c, i) => {
    bg.addColorStop(n === 1 ? 0 : i / (n - 1), c);
  });
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // CAPSULES: darkest top -> lightest bottom, overlapping stack
  const cardW = 640;
  const cardH = 196;
  const x = (W - cardW) / 2;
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

  waterMark(ctx, sorted[0]);
}

function panels(ctx: CanvasRenderingContext2D, p: Palettes) {
  const h = 1080;
  const sorted = [...p.color].sort((a, b) => luminance(a) - luminance(b));
  const n = sorted.length;

  const bg = ctx.createLinearGradient(0, 0, W, 0);
  [...sorted].reverse().forEach((c, i) => {
    bg.addColorStop(n === 1 ? 0 : i / (n - 1), c);
  });
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, h);

  const cardW = 210;
  const cardH = 620;
  const y = 105;
  const left = 105;
  const right = W - 105;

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
      n === 1 ? W / 2 : left + r + (i * (right - left - r * 2)) / (n - 1);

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

  waterMark(ctx, sorted[0], W, h);
}

function strips(ctx: CanvasRenderingContext2D, p: Palettes) {
  const w = 1600;
  const h = 900;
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

function swap(ctx: CanvasRenderingContext2D, p: Palettes){
  const w = 1080;
  const h = 1080;

  const bands = bestCycle(p.color);
  const n = bands.length;
  const bandH = h / n;

  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, i * bandH, w, bandH + 1);

    const textColor = bands[(i - 1 + n) % n];
    ctx.fillStyle = textColor;
    ctx.font = "800 " + Math.min(92, bandH * 0.42) + "px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(c.toUpperCase(), w / 2, i * bandH + bandH / 2 + Math.min(92, bandH * 0.42) * 0.36);
  })

  return waterMark(ctx, bands[n - 1], w, h);
}

const draw: Record<
  ImageTemplate,
  (ctx: CanvasRenderingContext2D, p: Palettes) => void
> = {
  capsule,
  panels,
  strips,
  swap
};

export function downloadImage(p: Palettes, template: ImageTemplate) {
  const canvas = document.createElement("canvas");
  const [width, height] = SIZES[template];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  draw[template](ctx, p);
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
