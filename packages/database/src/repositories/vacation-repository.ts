import { eq } from "drizzle-orm";
import type { HeaterSnapshot } from "@rheem/shared";
import type { Database } from "../database.js";
import * as schema from "../../schema.js";

export function createVacationRepository(db: Database) {
  return {
    async syncFromSnapshot(householdId: number, snapshot: HeaterSnapshot) {
      if (!snapshot.vacationState) return;
      const values = {
        vacationMode: snapshot.vacationState === "Permanent" ? "low_power" : "off",
        updatedAt: new Date(),
      };

      await db
        .insert(schema.vacationSchedule)
        .values({
          householdId,
          isActive: snapshot.vacationState !== "Off",
          vacationMode: values.vacationMode,
          updatedAt: values.updatedAt,
        })
        .onConflictDoUpdate({
          target: schema.vacationSchedule.householdId,
          set: values,
        });
    },

    async get(householdId: number) {
      const [row] = await db
        .select()
        .from(schema.vacationSchedule)
        .where(eq(schema.vacationSchedule.householdId, householdId))
        .limit(1);
      return row;
    },

    async upsertPlan(householdId: number, values: {
      departureDate?: Date;
      returnDate?: Date;
      isActive: boolean;
      vacationMode?: "low_power" | "off" | "standby";
    }) {
      const [existing] = await db
        .select({ id: schema.vacationSchedule.id })
        .from(schema.vacationSchedule)
        .where(eq(schema.vacationSchedule.householdId, householdId))
        .limit(1);

      const rowValues = {
        departureDate: values.departureDate,
        returnDate: values.returnDate,
        isActive: values.isActive,
        vacationMode: values.vacationMode ?? "low_power",
        updatedAt: new Date(),
      };

      if (existing) {
        const [row] = await db
          .update(schema.vacationSchedule)
          .set(rowValues)
          .where(eq(schema.vacationSchedule.id, existing.id))
          .returning();
        return row;
      }

      const [row] = await db
        .insert(schema.vacationSchedule)
        .values({ householdId, ...rowValues })
        .returning();
      return row;
    },
  };
}
