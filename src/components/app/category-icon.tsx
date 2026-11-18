import { CircleDot, Construction, Lightbulb, Trash2, Droplets, Waves, Landmark, HelpCircle, type LucideProps } from "lucide-react";
import type { Category } from "@/lib/civic/constants";

const ICONS: Record<Category, React.ComponentType<LucideProps>> = {
  pothole: CircleDot,
  damaged_road: Construction,
  streetlight: Lightbulb,
  garbage: Trash2,
  water_leakage: Droplets,
  drainage: Waves,
  public_property: Landmark,
  other: HelpCircle,
};

export function CategoryIcon({ category, ...props }: { category: Category } & LucideProps) {
  const Icon = ICONS[category] ?? HelpCircle;
  return <Icon aria-hidden {...props} />;
}
