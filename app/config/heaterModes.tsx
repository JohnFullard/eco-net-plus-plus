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
  off: { label: "Off", color: "#6B7280", icon: <Power size={20} /> },
  vacation: {
    label: "Vacation",
    color: "#06B6D4",
    icon: <PalmtreeIcon size={20} />,
  },
  energySaver: {
    label: "Energy Saver",
    color: "#10B981",
    icon: <Leaf size={20} />,
  },
  highDemand: {
    label: "High Demand",
    color: "#DC2626",
    icon: <Flame size={20} />,
  },
  electric: {
    label: "Electric",
    color: "#FBBF24",
    icon: <Plug size={20} />,
  },
  heatPump: {
    label: "Heat Pump",
    color: "#0EA5E9",
    icon: <Fan size={20} />,
  },
};
