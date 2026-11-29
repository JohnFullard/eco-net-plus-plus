import { and, eq } from "drizzle-orm";
import type { Database } from "../database.js";
import * as schema from "../../schema.js";

export function createHouseholdRepository(db: Database) {
  return {
    async ensureActiveScope() {
      const [device] = await db
        .select({
          householdId: schema.devices.householdId,
          deviceId: schema.devices.id,
        })
        .from(schema.devices)
        .where(eq(schema.devices.isActive, true))
        .limit(1);

      if (device) return device;

      const [existingHousehold] = await db
        .select({ householdId: schema.households.id })
        .from(schema.households)
        .orderBy(schema.households.id)
        .limit(1);

      const householdId =
        existingHousehold?.householdId ??
        (
          await db
            .insert(schema.households)
            .values({ name: "Home" })
            .returning({ householdId: schema.households.id })
        )[0].householdId;

      const [deviceRow] = await db
        .insert(schema.devices)
        .values({
          householdId,
          name: "Rheem Water Heater",
          serialNumber: "pending",
          apiKey: `pending-${householdId}`,
          isActive: true,
        })
        .onConflictDoUpdate({
          target: schema.devices.householdId,
          set: { isActive: true, updatedAt: new Date() },
        })
        .returning({
          householdId: schema.devices.householdId,
          deviceId: schema.devices.id,
        });

      return deviceRow;
    },

    async getHousehold(householdId: number) {
      const [row] = await db
        .select()
        .from(schema.households)
        .where(eq(schema.households.id, householdId))
        .limit(1);
      return row;
    },

    async updateHousehold(householdId: number, values: { name: string }) {
      const [row] = await db
        .update(schema.households)
        .set({ ...values, updatedAt: new Date() })
        .where(eq(schema.households.id, householdId))
        .returning();
      return row;
    },

    async getHouseholdMemberIds(householdId: number) {
      return db
        .select({
          id: schema.users.id,
          email: schema.users.email,
          name: schema.users.name,
          role: schema.users.role,
          isActive: schema.users.isActive,
        })
        .from(schema.users)
        .where(and(eq(schema.users.householdId, householdId), eq(schema.users.isActive, true)));
    },
  };
}
