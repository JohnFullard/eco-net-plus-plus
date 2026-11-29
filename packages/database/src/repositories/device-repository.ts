import { eq } from "drizzle-orm";
import type { HeaterSnapshot } from "@rheem/shared";
import type { Database } from "../database.js";
import * as schema from "../../schema.js";

export function createDeviceRepository(db: Database) {
  return {
    async getDeviceName(householdId: number) {
      const [device] = await db
        .select({ name: schema.devices.name })
        .from(schema.devices)
        .where(eq(schema.devices.householdId, householdId))
        .limit(1);
      return device?.name ?? "Rheem Water Heater";
    },

    async updateFromSnapshot(householdId: number, snapshot: HeaterSnapshot) {
      await db
        .update(schema.devices)
        .set({
          serialNumber: snapshot.serialNumber ?? "pending",
          lastHeartbeat: new Date(snapshot.receivedAt),
          updatedAt: new Date(snapshot.receivedAt),
        })
        .where(eq(schema.devices.householdId, householdId));
    },

    async updateName(householdId: number, name: string) {
      const [device] = await db
        .update(schema.devices)
        .set({ name, updatedAt: new Date() })
        .where(eq(schema.devices.householdId, householdId))
        .returning();
      return device;
    },
  };
}
