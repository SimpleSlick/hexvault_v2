export type Palette = {
  id: number;
  name: string;
  colors: string[];
  saved?: boolean;
};

export const RECENT_PALETTES: Palette[] = [
  { id: 1, name: "Sunset Vibes", colors: ["#FF6B6B", "#FFA94D", "#FFD43B", "#845EF7"] },
  { id: 2, name: "Neon City", colors: ["#00F5D4", "#00BBF9", "#9B5DE5", "#F15BB5"] },
  { id: 3, name: "Ocean Deep", colors: ["#03045E", "#0077B6", "#00B4D8", "#90E0EF"] },
  { id: 4, name: "Pastel Dream", colors: ["#FFC8DD", "#FFAFCC", "#BDE0FE", "#A2D2FF"] },
];

export const NAV_ITEMS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "search", label: "Search", icon: "search" },
  { id: "collections", label: "Collections", icon: "collections" },
  { id: "saved", label: "Saved", icon: "saved" },
] as const;

export type NavId = typeof NAV_ITEMS[number]["id"];