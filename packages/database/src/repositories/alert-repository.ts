import type { HeaterSnapshot } from "@rheem/shared";
import { and, desc, eq } from "drizzle-orm";
import * as schema from "../../schema.js";
import type { Database } from "../database.js";

function activeAlertMessages(snapshot: HeaterSnapshot) {
  return [
    snapshot.alarm1,
    snapshot.alarm2,
    snapshot.alarm3,
    snapshot.alarm4,
  ].filter((value): value is string => {
    if (!value) return false;
    const normalized = value.trim().toLowerCase();
    return (
      normalized !== "" && normalized !== "none" && normalized !== "no alarm"
    );
  });
}

export function createAlertRepository(db: Database) {
  let syncQueue: Promise<void> = Promise.resolve();

  return {
    async sync(householdId: number, snapshot: HeaterSnapshot) {
      const run = async () => {
        const active = activeAlertMessages(snapshot);

        for (const alertMessage of active) {
          const [existing] = await db
            .select({ id: schema.alerts.id })
            .from(schema.alerts)
            .where(
              and(
                eq(schema.alerts.householdId, householdId),
                eq(schema.alerts.alertMessage, alertMessage),
                eq(schema.alerts.isResolved, false),
              ),
            )
            .limit(1);

          if (!existing) {
            await db.insert(schema.alerts).values({
              householdId,
              timestamp: new Date(snapshot.receivedAt),
              alertCode: alertMessage.slice(0, 50),
              alertMessage,
              severity: "warning",
              isResolved: false,
            });
          }
        }

        if (snapshot.activeAlerts === 0) {
          await db
            .update(schema.alerts)
            .set({ isResolved: true })
            .where(
              and(
                eq(schema.alerts.householdId, householdId),
                eq(schema.alerts.isResolved, false),
              ),
            );
        }

        for (const historyMessage of [
          snapshot.alarmHistory1,
          snapshot.alarmHistory2,
        ]) {
          if (!historyMessage?.trim()) continue;
          const [existing] = await db
            .select({ id: schema.alerts.id })
            .from(schema.alerts)
            .where(
              and(
                eq(schema.alerts.householdId, householdId),
                eq(schema.alerts.alertMessage, historyMessage),
              ),
            )
            .limit(1);

          if (!existing) {
            await db.insert(schema.alerts).values({
              householdId,
              timestamp: new Date(snapshot.receivedAt),
              alertCode: historyMessage.slice(0, 50),
              alertMessage: historyMessage,
              severity: "warning",
              isResolved: true,
            });
          }
        }

        const householdAlerts = await db
          .select()
          .from(schema.alerts)
          .where(eq(schema.alerts.householdId, householdId))
          .orderBy(desc(schema.alerts.timestamp), desc(schema.alerts.id));
        const seen = new Set<string>();
        for (const alert of householdAlerts) {
          if (seen.has(alert.alertMessage)) {
            await db
              .delete(schema.alerts)
              .where(eq(schema.alerts.id, alert.id));
          } else {
            seen.add(alert.alertMessage);
          }
        }
      };

      syncQueue = syncQueue.then(run, run);
      await syncQueue;
    },

    async list(householdId: number, limit = 100) {
      return db
        .select()
        .from(schema.alerts)
        .where(eq(schema.alerts.householdId, householdId))
        .orderBy(desc(schema.alerts.timestamp))
        .limit(limit);
    },
  };
}
