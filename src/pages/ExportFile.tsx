import { useEffect, useState } from "react";
import { FileDown, Download, Copy, Package, Check } from "lucide-react";
import { FORMATS, preview, download, type Format } from "../lib/export";
import { toast } from "../components/Toast";
import {
  IMAGE_TEMPLATES,
  downloadImage,
  imagePreview,
  type ImageTemplate,
} from "../lib/exportImage";
import type { Palette } from "../App";

const GROUPS: { title: string; items: [Format, string][] }[] = [
  {
    title: "Code",
    items: [
      ["css", "CSS variables"],
      ["json", "JS / API"],
      ["xml", "Android / config"],
      ["yaml", "Config"],
      ["toml", "Config"],
    ],
  },
  {
    title: "Data",
    items: [
      ["txt", "Plain list"],
      ["csv", "Excel / Sheets"],
      ["svg", "Image / web"],
    ],
  },
  {
    title: "Design tools",
    items: [
      ["gpl", "GIMP / Krita"],
      ["aco", " Adobe Color Swatch"],
      ["ase", " Adobe Swatch Exchange"],
      ["act", " Adobe Color table"],
    ],
  },
];

const glass: React.CSSProperties = {
  background: "rgba(52,52,62,0.42)",
  backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
  WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
  border: "1px solid rgba(255,255,255,0.22)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.28), 0 16px 40px rgba(0,0,0,0.35)",
};
const violet: React.CSSProperties = {
  background:
    "linear-gradient(135deg, rgba(139,92,246,0.60), rgba(109,40,217,0.42))",
  backdropFilter: "blur(20px) saturate(180%)",
  WebkitBackdropFilter: "blur(20px) saturate(180%)",
  border: "1px solid rgba(255,255,255,0.30)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.35), 0 12px 32px rgba(124,58,237,0.40)",
};

type Props = {
  palettes: Palette[];
  activeId: number;
  setActiveId: React.Dispatch<React.SetStateAction<number>>;
};

export default function ExportFile({
  palettes,
  activeId: id,
  setActiveId: setId,
}: Props) {
  const [kind, setKind] = useState<"file" | "image">("file");
  const [format, setFormat] = useState<Format>("css");
  const [template, setTemplate] = useState<ImageTemplate>("capsule");
  const [imgPreview, setImgPreview] = useState("");
  const [fileName, setFileName] = useState("");
  const [copied, setCopied] = useState(false);

  const palette = palettes.find((p) => p.id === id) ?? palettes[0];
  const named = { ...palette, name: fileName.trim() || palette.name };
  const text = preview(named, format);
  const size = text ? new Blob([text]).size : format === "act" ? 772 : 0;
  const ext = kind === "image" ? "png" : format;

  useEffect(() => {
    if (kind !== "image") return;
    let alive = true;
    imagePreview(named, template).then((url) => alive && setImgPreview(url));
    return () => {
      alive = false;
    };
  }, [kind, named.name, named.color.join(","), template]);

  const copyCode = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
    toast("Code copied", "." + format);
  };

  if (!palette) return null;

  return (
    <div className="px-6 py-6 text-white">
      <h1 className="flex items-center gap-2.5 text-2xl font-bold">
        <FileDown className="text-violet-400" /> Vault Export
      </h1>
      <p className="mt-1 text-sm text-white/50">
        Export any palette as a file, code or design-tool swatches.
      </p>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
        {/* LEFT: choices */}
        <div className="min-w-0">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/40">
            Palette
          </p>
          <div className="flex gap-3 overflow-x-auto px-1 pt-2 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {palettes.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setId(p.id);
                  setFileName("");
                }}
                className="shrink-0 rounded-2xl p-3 text-left transition hover:-translate-y-0.5"
                style={{
                  ...glass,
                  outline:
                    id === p.id ? "2px solid rgba(167,139,250,0.9)" : "none",
                }}
              >
                <span className="flex overflow-hidden rounded-lg">
                  {p.color.map((c, i) => (
                    <span
                      key={c + i}
                      style={{ background: c, width: 34, height: 34 }}
                    />
                  ))}
                </span>
                <span className="mt-2 block text-sm font-medium">{p.name}</span>
                <span className="text-xs text-white/45">
                  {p.color.length} colors
                </span>
              </button>
            ))}
          </div>

          {GROUPS.map((g) => (
            <div key={g.title} className="mt-5">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/40">
                {g.title}
              </p>
              <div className="flex flex-wrap gap-2">
                {g.items.map(([f, use]) => (
                  <button
                    key={f}
                    onClick={() => {
                      setFormat(f);
                      setKind("file");
                    }}
                    className="min-w-32 flex-1 rounded-xl px-4 py-2.5 text-left transition hover:-translate-y-0.5"
                    style={kind === "file" && format === f ? violet : glass}
                  >
                    <span className="block font-mono text-sm font-semibold uppercase">
                      .{f}
                    </span>
                    <span className="block text-white/55" style={{ fontSize: 11 }}>
                      {use}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="mt-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/40">
              Image · PNG
            </p>
            <div className="flex flex-wrap gap-2">
              {IMAGE_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTemplate(t.id);
                    setKind("image");
                  }}
                  className="min-w-32 flex-1 rounded-xl px-4 py-2.5 text-left transition hover:-translate-y-0.5"
                  style={kind === "image" && template === t.id ? violet : glass}
                >
                  <span className="block text-sm font-semibold">{t.label}</span>
                  <span className="block text-white/55" style={{ fontSize: 11 }}>
                    PNG poster
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: sticky preview */}
        <div className="min-w-0 xl:sticky xl:top-6">
          <div
            className="flex overflow-hidden rounded-3xl"
            style={{ height: 150, ...glass, padding: 6, gap: 6 }}
          >
            {palette.color.map((c, i) => (
              <button
                key={c + i}
                title={"Copy " + c}
                onClick={async () => {
                  await navigator.clipboard.writeText(c);
                  toast("Color copied", c);
                }}
                className="group relative flex-1 overflow-hidden rounded-2xl transition-all duration-500 hover:flex-[2.2]"
                style={{ background: c }}
              >
                <span
                  className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-white opacity-0 transition group-hover:opacity-100"
                  style={{
                    background: "rgba(0,0,0,0.45)",
                    backdropFilter: "blur(8px)",
                    fontSize: 11,
                  }}
                >
                  {c}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-2xl p-3" style={glass}>
            <label className="text-xs text-white/45">File name</label>
            <div className="mt-1.5 flex items-center gap-1">
              <input
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder={palette.name}
                className="w-full min-w-0 rounded-lg bg-white/[0.07] px-3 py-2 text-sm outline-none placeholder:text-white/35 focus:ring-1 focus:ring-violet-400/70"
              />
              <span className="shrink-0 font-mono text-sm text-violet-300">
                .{ext}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-white/40">
              {kind === "file" && size ? size + " bytes · " : ""}
              {palette.color.length} colors
            </p>
          </div>

          {kind === "file" ? (
            <>
              <div className="relative mt-4 rounded-2xl p-4" style={glass}>
                {text ? (
                  <>
                    <button
                      onClick={copyCode}
                      className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-white/80 transition hover:text-white"
                      style={{
                        background: "rgba(255,255,255,0.08)",
                        border: "1px solid rgba(255,255,255,0.22)",
                        backdropFilter: "blur(12px)",
                      }}
                    >
                      {copied ? <Check size={13} /> : <Copy size={13} />}{" "}
                      {copied ? "Copied" : "Copy code"}
                    </button>
                    <pre
                      className="max-h-96 overflow-auto whitespace-pre-wrap break-all pr-28 font-mono text-white/85"
                      style={{ fontSize: 13 }}
                    >
                      {text}
                    </pre>
                  </>
                ) : (
                  <p className="text-sm text-white/55">
                    Binary swatch file, opens in Photoshop / Adobe apps. No
                    text preview.
                  </p>
                )}
              </div>

              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => {
                    download(named, format);
                    toast("Exported " + named.name + "." + format);
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition hover:-translate-y-0.5"
                  style={violet}
                >
                  <Download size={16} /> Download .{format}
                </button>
                <button
                  onClick={() => {
                    FORMATS.forEach((f, i) =>
                      setTimeout(() => download(named, f), i * 250),
                    );
                    toast("Exporting all 12 formats");
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-white/85 transition hover:-translate-y-0.5 hover:text-white"
                  style={glass}
                >
                  <Package size={16} /> Download all 12
                </button>
              </div>
            </>
          ) : (
            <>
              <div
                className="mt-4 flex justify-center rounded-2xl p-4"
                style={glass}
              >
                {imgPreview ? (
                  <img
                    src={imgPreview}
                    alt={template}
                    className="rounded-xl"
                    style={{
                      maxHeight: 520,
                      maxWidth: "100%",
                      display: "block",
                      boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
                    }}
                  />
                ) : (
                  <p className="text-sm text-white/55">Rendering preview…</p>
                )}
              </div>

              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => {
                    downloadImage(named, template);
                    toast("Image exported", template);
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition hover:-translate-y-0.5"
                  style={violet}
                >
                  <Download size={16} /> Download PNG
                </button>
                <button
                  onClick={() => {
                    IMAGE_TEMPLATES.forEach((t, i) =>
                      setTimeout(() => downloadImage(named, t.id), i * 350),
                    );
                    toast(
                      "Exporting all " + IMAGE_TEMPLATES.length + " images",
                    );
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-white/85 transition hover:-translate-y-0.5 hover:text-white"
                  style={glass}
                >
                  <Package size={16} /> Download all {IMAGE_TEMPLATES.length}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}