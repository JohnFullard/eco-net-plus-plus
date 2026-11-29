import { eq } from "drizzle-orm";
import type { HeaterSnapshot } from "@rheem/shared";
import type { Database } from "../database.js";
import * as schema from "../../schema.js";

export function createThermostatRepository(db: Database) {
  return {
    async upsertLatest(householdId: number, snapshot: HeaterSnapshot) {
      const [existing] = await db
        .select({ hotWaterAvailable: schema.thermostatState.hotWaterAvailable })
        .from(schema.thermostatState)
        .where(eq(schema.thermostatState.householdId, householdId))
        .limit(1);
      const hotWaterAvailable =
        snapshot.hotWaterAvailablePercent?.toFixed(2) ??
        existing?.hotWaterAvailable ??
        undefined;

      const values = {
        householdId,
        mode: snapshot.mode ?? "heat_pump",
        temperatureSetpoint: snapshot.setpointF?.toFixed(2) ?? "120",
        currentUpperTankTemp: snapshot.upperTankTempF?.toFixed(2),
        currentLowerTankTemp: snapshot.lowerTankTempF?.toFixed(2),
        upperHeatingElementOn: snapshot.upperElementOn,
        lowerHeatingElementOn: snapshot.lowerElementOn,
        compressorOn: snapshot.compressorOn,
        hotWaterAvailable,
        climateMode: snapshot.espMode,
        climatePreset: snapshot.espPreset,
        climateAction: snapshot.climateAction,
        currentTankTemp: snapshot.currentTankTempF?.toFixed(2),
        vacationState: snapshot.vacationState,
        currentPowerW: snapshot.powerW?.toFixed(2),
        currentCurrentA: snapshot.currentA?.toFixed(3),
        lastUpdated: new Date(snapshot.receivedAt),
      };

      await db
        .insert(schema.thermostatState)
        .values(values)
        .onConflictDoUpdate({
          target: schema.thermostatState.householdId,
          set: values,
        });
    },

    async getLatest(householdId: number) {
      const [row] = await db
        .select()
        .from(schema.thermostatState)
        .where(eq(schema.thermostatState.householdId, householdId))
        .limit(1);
      return row;
    },
  };
}
