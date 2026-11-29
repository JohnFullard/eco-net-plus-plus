import { and, desc, eq } from "drizzle-orm";
import type { Database } from "../database.js";
import * as schema from "../../schema.js";

export interface ScheduleSlotInput {
  name: string;
  startTime: string;
  endTime: string;
  temperatureSetpoint: number;
  mode: string;
  recurrenceDays: number[];
  isActive?: boolean;
}

export function createScheduleRepository(db: Database) {
  return {
    async list(householdId: number) {
      return db
        .select()
        .from(schema.scheduleSlots)
        .where(eq(schema.scheduleSlots.householdId, householdId))
        .orderBy(schema.scheduleSlots.startTime);
    },

    async create(householdId: number, input: ScheduleSlotInput) {
      const [row] = await db
        .insert(schema.scheduleSlots)
        .values({
          householdId,
          name: input.name,
          startTime: input.startTime,
          endTime: input.endTime,
          temperatureSetpoint: input.temperatureSetpoint.toFixed(2),
          mode: input.mode,
          recurrenceDays: input.recurrenceDays,
          isActive: input.isActive ?? true,
        })
        .returning();
      return row;
    },

    async update(householdId: number, slotId: number, input: Partial<ScheduleSlotInput>) {
      const updates: Partial<typeof schema.scheduleSlots.$inferInsert> = {
        updatedAt: new Date(),
      };

      if (input.name !== undefined) {
        updates.name = input.name;
      }
      if (input.startTime !== undefined) {
        updates.startTime = input.startTime;
      }
      if (input.endTime !== undefined) {
        updates.endTime = input.endTime;
      }
      if (input.temperatureSetpoint !== undefined) {
        updates.temperatureSetpoint = input.temperatureSetpoint.toFixed(2);
      }
      if (input.mode !== undefined) {
        updates.mode = input.mode;
      }
      if (input.recurrenceDays !== undefined) {
        updates.recurrenceDays = input.recurrenceDays;
      }
      if (input.isActive !== undefined) {
        updates.isActive = input.isActive;
      }

      const [row] = await db
        .update(schema.scheduleSlots)
        .set(updates)
        .where(and(
          eq(schema.scheduleSlots.id, slotId),
          eq(schema.scheduleSlots.householdId, householdId),
        ))
        .returning();
      return row;
    },

    async remove(householdId: number, slotId: number) {
      await db
        .delete(schema.scheduleSlots)
        .where(and(
          eq(schema.scheduleSlots.id, slotId),
          eq(schema.scheduleSlots.householdId, householdId),
        ));
    },
  };
}
