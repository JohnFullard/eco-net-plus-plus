import { and, desc, eq, gte, lte } from "drizzle-orm";
import type { HeaterSnapshot } from "@rheem/shared";
import type { Database } from "../database.js";
import * as schema from "../../schema.js";

export function createStateChangeRepository(db: Database) {
  return {
    async record(
      householdId: number,
      component: "compressor" | "upper_heating" | "lower_heating",
      on: boolean,
      snapshot: HeaterSnapshot,
    ) {
      await db.insert(schema.stateChanges).values({
        householdId,
        timestamp: new Date(snapshot.receivedAt),
        component,
        newState: on,
        powerW: snapshot.powerW?.toFixed(2),
      });
    },

    async list(householdId: number, limit = 100) {
      return db
        .select()
        .from(schema.stateChanges)
        .where(eq(schema.stateChanges.householdId, householdId))
        .orderBy(desc(schema.stateChanges.timestamp))
        .limit(limit);
    },

    async listRange(householdId: number, start: Date, end: Date) {
      return db
        .select()
        .from(schema.stateChanges)
        .where(and(
          gte(schema.stateChanges.timestamp, start),
          lte(schema.stateChanges.timestamp, end),
          eq(schema.stateChanges.householdId, householdId),
        ))
        .orderBy(schema.stateChanges.timestamp);
    },
  };
}
