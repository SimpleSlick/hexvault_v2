type Props = {
  name: string;
  colors: string[];
  active: boolean;
  onSelect: () => void;
  onDelete: () => void;
};

export default function PaletteCard({ name, colors, active, onSelect, onDelete }: Props) {
  return (
    <div
      onClick={onSelect}
      className={`w-[160px] shrink-0 cursor-pointer overflow-hidden rounded-xl border bg-[#1e1e1e] ${active ? "border-[#7c6cff] ring-2 ring-[#7c6cff]/60" : "border-white/10"}`}
    >
        <div className="flex h-[62px]">
            {colors.map((c, i) => {
                return <div key={i} className="flex-1" style={{background: c}} />
            })}
        </div>

        <div className="flex items-center justify-between px-3 py-2.5">
            <span className="truncate text-[14px] text-white/90">{name}</span>

                    <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="text-white/40 hover:text-white"
        >
          ...
        </button>
        </div>
    </div>
  );
}