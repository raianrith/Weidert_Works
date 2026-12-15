import type { ItemType } from "./types";

export const btnBrand =
  "rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-[0_8px_18px_rgba(255,103,0,0.28)] transition duration-200 ease-out hover:bg-[#e85d00] active:scale-[0.99] disabled:opacity-60";

export const TYPE_STYLE: Record<
  ItemType,
  {
    hex: string;
    icon: string;
    label: string;
    wash: string;
    chip: string;
    edge: string;
    selected: string;
    dot: string;
    metric: string;
  }
> = {
  rock: {
    hex: "#FF6700",
    icon: "bg-[#FF6700] text-white",
    label: "text-[#C2410C]",
    wash: "bg-[#FFF4EC]",
    chip: "bg-[#FF6700]/15 text-[#9A3E00]",
    edge: "border-l-[#FF6700]",
    selected: "bg-[#FF6700] text-white",
    dot: "bg-[#FF6700]",
    metric: "border-t-[3px] border-[#FF6700]",
  },
  project: {
    hex: "#1F6B56",
    icon: "bg-[#1F6B56] text-white",
    label: "text-[#145244]",
    wash: "bg-[#E8F4F0]",
    chip: "bg-[#1F6B56]/12 text-[#145244]",
    edge: "border-l-[#1F6B56]",
    selected: "bg-[#1F6B56] text-white",
    dot: "bg-[#1F6B56]",
    metric: "border-t-[3px] border-[#1F6B56]",
  },
  fix: {
    hex: "#CCA92C",
    icon: "bg-[#CCA92C] text-[#112721]",
    label: "text-[#8A6D0B]",
    wash: "bg-[#FBF6E3]",
    chip: "bg-[#CCA92C]/30 text-[#6B5408]",
    edge: "border-l-[#CCA92C]",
    selected: "bg-[#CCA92C] text-[#112721]",
    dot: "bg-[#CCA92C]",
    metric: "border-t-[3px] border-[#CCA92C]",
  },
};
