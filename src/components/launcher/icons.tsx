import {
  Car,
  Clapperboard,
  CloudSun,
  Film,
  Folder,
  Gamepad2,
  Gauge,
  Globe,
  Image,
  LayoutGrid,
  Mic,
  Music,
  Play,
  Radio,
  ScanEye,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { IconName } from "@/lib/launcher/types";

const ICONS: Record<IconName, LucideIcon> = {
  clapperboard: Clapperboard,
  gauge: Gauge,
  car: Car,
  film: Film,
  folder: Folder,
  scan: ScanEye,
  music: Music,
  globe: Globe,
  store: Store,
  radio: Radio,
  image: Image,
  gamepad: Gamepad2,
  star: Star,
  layout: LayoutGrid,
  play: Play,
  spark: Sparkles,
  cloud: CloudSun,
  settings: Settings,
  search: Search,
  mic: Mic,
  wrench: Wrench,
  sliders: SlidersHorizontal,
};

export function Mark({ name, className }: { name: IconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}
