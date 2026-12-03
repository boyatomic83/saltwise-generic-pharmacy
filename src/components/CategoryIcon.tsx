import { Activity, Droplet, Flame, Flower2, HeartPulse, LayoutGrid, ShieldPlus, type LucideIcon } from "lucide-react";
import type { Category } from "@/types";

const ICONS: Record<Category | "All", LucideIcon> = {
  All: LayoutGrid,
  Diabetes: Droplet,
  "Cardiac & BP": HeartPulse,
  Gastro: Flame,
  Antibiotics: ShieldPlus,
  Thyroid: Activity,
  Allergy: Flower2,
};

export function CategoryIcon({ category, className }: { category: Category | "All"; className?: string }) {
  const Icon = ICONS[category];
  return <Icon className={className} aria-hidden="true" />;
}
