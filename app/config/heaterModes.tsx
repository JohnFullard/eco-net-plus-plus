import {
  Fan,
  Flame,
  Leaf,
  PalmtreeIcon,
  Plug,
  Power,
} from "lucide-react";
import type { HeaterMode } from "@/app/types/heater";

export const HEATER_MODES: Record<
  HeaterMode,
  { label: string; color: string; icon: React.ReactNode }
> = {
  off: { label: "Off", color: "var(--mode-off)", icon: <Power size={20} /> },
  vacation: {
    label: "Vacation",
    color: "var(--mode-vacation)",
    icon: <PalmtreeIcon size={20} />,
  },
  energySaver: {
    label: "Energy Saver",
    color: "var(--mode-energy-saver)",
    icon: <Leaf size={20} />,
  },
  highDemand: {
    label: "High Demand",
    color: "var(--mode-high-demand)",
    icon: <Flame size={20} />,
  },
  electric: {
    label: "Electric",
    color: "var(--mode-electric)",
    icon: <Plug size={20} />,
  },
  heatPump: {
    label: "Heat Pump",
    color: "var(--mode-heat-pump)",
    icon: <Fan size={20} />,
  },
};
