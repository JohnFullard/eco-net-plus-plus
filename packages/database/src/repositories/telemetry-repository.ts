import { eq } from "drizzle-orm";
import type { HeaterSnapshot } from "@rheem/shared";
import type { Database } from "../database.js";
import * as schema from "../../schema.js";

export function createTelemetryRepository(db: Database) {
  return {
    async upsertLatest(householdId: number, snapshot: HeaterSnapshot) {
      const values = {
        householdId,
        model: snapshot.modelNumber,
        serialNumber: snapshot.serialNumber,
        firmwareVersion: snapshot.softwareVersion,
        suctionTemp: snapshot.suctionTempF?.toFixed(2),
        evaporatorTemp: snapshot.evaporatorTempF?.toFixed(2),
        ambientTemp: snapshot.ambientTempF?.toFixed(2),
        dischargeTemp: snapshot.dischargeTempF?.toFixed(2),
        expansionValvePosition: snapshot.expansionValvePosition?.toFixed(2),
        wifiSignalDbm: snapshot.wifiSignalDbm?.toFixed(2),
        upperHeatingElementTotalRuntime: snapshot.upperHeatingElementRuntimeHours === undefined
          ? undefined
          : Math.round(snapshot.upperHeatingElementRuntimeHours),
        lowerHeatingElementTotalRuntime: snapshot.lowerHeatingElementRuntimeHours === undefined
          ? undefined
          : Math.round(snapshot.lowerHeatingElementRuntimeHours),
        fanHighSpeedRuntime: snapshot.fanHighSpeedRuntimeHours === undefined
          ? undefined
          : Math.round(snapshot.fanHighSpeedRuntimeHours),
        fanLowSpeedRuntime: snapshot.fanLowSpeedRuntimeHours === undefined
          ? undefined
          : Math.round(snapshot.fanLowSpeedRuntimeHours),
        compressorRuntime: snapshot.compressorRuntimeHours === undefined
          ? undefined
          : Math.round(snapshot.compressorRuntimeHours),
        fanSpeed: snapshot.fanSpeed,
        unitType: snapshot.unitType,
        beepOnAlarm: snapshot.beepOnAlarm,
        screenAdjustmentLock: snapshot.screenAdjustmentLock,
        screenUnitCelsius: snapshot.screenUnitCelsius,
        lastUpdated: new Date(snapshot.receivedAt),
      };

      await db
        .insert(schema.deviceTelemetry)
        .values(values)
        .onConflictDoUpdate({
          target: schema.deviceTelemetry.householdId,
          set: values,
        });
    },

    async getLatest(householdId: number) {
      const [row] = await db
        .select()
        .from(schema.deviceTelemetry)
        .where(eq(schema.deviceTelemetry.householdId, householdId))
        .limit(1);
      return row;
    },
  };
}
