import WaterHeaterOverview from "./components/WaterHeaterOverview";
import {
  createDatabase,
  createHouseholdRepository,
  createThermostatRepository,
  createDeviceRepository,
} from "@rheem/database";
import type { HeaterMode } from "@rheem/shared";
import { Suspense } from "react";

export default function Home() {
  return (
    <Suspense fallback={<WaterHeaterOverview />}>
      <DatabaseWaterHeaterOverview />
    </Suspense>
  );
}

async function DatabaseWaterHeaterOverview() {
  let deviceName: string | undefined;
  let upperTemp: number | undefined;
  let lowerTemp: number | undefined;
  let setpoint: number | undefined;
  let mode: HeaterMode | undefined;
  let upperElementOn: boolean | undefined;
  let lowerElementOn: boolean | undefined;
  let compressorOn: boolean | undefined;
  let hotWaterAvailable: number | undefined;

  try {
    const db = createDatabase();
    const scope = await createHouseholdRepository(db).ensureActiveScope();
    const thermostat = await createThermostatRepository(db).getLatest(
      scope.householdId,
    );
    deviceName = await createDeviceRepository(db).getDeviceName(
      scope.householdId,
    );
    upperTemp = thermostat?.currentUpperTankTemp
      ? Number(thermostat.currentUpperTankTemp)
      : undefined;
    lowerTemp = thermostat?.currentLowerTankTemp
      ? Number(thermostat.currentLowerTankTemp)
      : undefined;
    setpoint = thermostat?.temperatureSetpoint
      ? Number(thermostat.temperatureSetpoint)
      : undefined;
    mode = mapDatabaseMode(
      thermostat?.mode,
      thermostat?.climatePreset ?? undefined,
      thermostat?.vacationState ?? undefined,
    );
    upperElementOn = thermostat?.upperHeatingElementOn ?? undefined;
    lowerElementOn = thermostat?.lowerHeatingElementOn ?? undefined;
    compressorOn = thermostat?.compressorOn ?? undefined;
    hotWaterAvailable =
      thermostat?.hotWaterAvailable != null
        ? Number(thermostat.hotWaterAvailable)
        : undefined;
  } catch (error) {
    console.error("Failed to load latest thermostat state:", error);
  }

  return (
    <WaterHeaterOverview
      deviceName={deviceName}
      upperTemp={upperTemp}
      lowerTemp={lowerTemp}
      setpoint={setpoint}
      mode={mode}
      upperElementOn={upperElementOn}
      lowerElementOn={lowerElementOn}
      compressorOn={compressorOn}
      hotWaterAvailable={hotWaterAvailable}
    />
  );
}

function mapDatabaseMode(
  mode?: string,
  preset?: string,
  vacationState?: string,
) {
  if (vacationState === "Permanent") return "vacation" as const;
  const authoritative = preset?.trim().toLowerCase();
  if (authoritative?.includes("eco")) return "energySaver" as const;
  if (authoritative?.includes("vacation")) return "vacation" as const;
  if (authoritative?.includes("off") || authoritative?.includes("no demand"))
    return "off" as const;
  if (authoritative?.includes("high demand")) return "highDemand" as const;
  if (authoritative?.includes("electric")) return "electric" as const;
  if (authoritative?.includes("heat pump")) return "heatPump" as const;

  switch (mode) {
    case "off":
      return "off" as const;
    case "vacation":
      return "vacation" as const;
    case "energy_saver":
      return "energySaver" as const;
    case "high_demand":
      return "highDemand" as const;
    case "electric":
      return "electric" as const;
    case "heat_pump":
    default:
      return "heatPump" as const;
  }
}
