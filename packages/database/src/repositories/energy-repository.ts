import { and, desc, eq, gte, isNull, lte, or, sql } from "drizzle-orm";
import type { HeaterSnapshot } from "@rheem/shared";
import type { Database } from "../database.js";
import * as schema from "../../schema.js";

export function createEnergyRepository(db: Database) {
  return {
    async insertSnapshot(householdId: number, snapshot: HeaterSnapshot) {
      if (
        snapshot.powerW === undefined ||
        snapshot.currentA === undefined ||
        snapshot.totalEnergyKwh === undefined ||
        snapshot.upperElementOn === undefined ||
        snapshot.lowerElementOn === undefined ||
        snapshot.compressorOn === undefined
      ) {
        return;
      }

      const timestamp = new Date(snapshot.receivedAt);
      const powerW = snapshot.powerW;
      const currentA = snapshot.currentA;
      const totalEnergy = snapshot.totalEnergyKwh;
      const upperElementOn = snapshot.upperElementOn;
      const lowerElementOn = snapshot.lowerElementOn;
      const compressorOn = snapshot.compressorOn;
      const totalEnergyKwh = totalEnergy.toFixed(4);

      await db.transaction(async (tx) => {
        const [insertedSnapshot] = await tx.insert(schema.energySnapshots).values([{
          householdId,
          timestamp,
          powerW: powerW.toFixed(2),
          currentA: currentA.toFixed(3),
          totalEnergyKwh,
          upperHeatingElementOn: upperElementOn,
          lowerHeatingElementOn: lowerElementOn,
          compressorOn,
          upperTankTemp: snapshot.upperTankTempF?.toFixed(2),
          lowerTankTemp: snapshot.lowerTankTempF?.toFixed(2),
        }]).returning({ id: schema.energySnapshots.id });

        const [openPeriod] = await tx
          .select()
          .from(schema.operatingPeriods)
          .where(and(
            eq(schema.operatingPeriods.householdId, householdId),
            isNull(schema.operatingPeriods.endDatetime),
          ))
          .orderBy(desc(schema.operatingPeriods.startDatetime))
          .limit(1);

        const stateChanged =
          openPeriod &&
          (
            openPeriod.compressorOn !== compressorOn ||
            openPeriod.upperElementOn !== upperElementOn ||
            openPeriod.lowerElementOn !== lowerElementOn
          );

        if (!openPeriod || stateChanged) {
          if (openPeriod) {
            const durationSeconds = Math.max(
              0,
              Math.floor((timestamp.getTime() - openPeriod.startDatetime.getTime()) / 1000),
            );
            const startEnergy = Number(openPeriod.startEnergyKwh);
            await tx
              .update(schema.operatingPeriods)
              .set({
                endDatetime: timestamp,
                durationSeconds,
                endEnergyKwh: totalEnergyKwh,
                energyConsumedKwh: Math.max(0, totalEnergy - startEnergy).toFixed(4),
                endSnapshotId: insertedSnapshot.id,
                updatedAt: timestamp,
              })
              .where(eq(schema.operatingPeriods.id, openPeriod.id));
          }

          await tx.insert(schema.operatingPeriods).values([{
            householdId,
            startDatetime: timestamp,
            compressorOn,
            upperElementOn: upperElementOn,
            lowerElementOn: lowerElementOn,
            startEnergyKwh: totalEnergyKwh,
            startSnapshotId: insertedSnapshot.id,
            createdAt: timestamp,
            updatedAt: timestamp,
          }]);
        } else {
          const durationSeconds = Math.max(
            0,
            Math.floor((timestamp.getTime() - openPeriod.startDatetime.getTime()) / 1000),
          );
          const startEnergy = Number(openPeriod.startEnergyKwh);
          await tx
            .update(schema.operatingPeriods)
            .set({
              durationSeconds,
              endEnergyKwh: totalEnergyKwh,
              energyConsumedKwh: Math.max(0, totalEnergy - startEnergy).toFixed(4),
              endSnapshotId: insertedSnapshot.id,
              updatedAt: timestamp,
            })
            .where(eq(schema.operatingPeriods.id, openPeriod.id));
        }
      });
    },

    async list(householdId: number, limit = 100) {
      return db
        .select()
        .from(schema.energySnapshots)
        .where(eq(schema.energySnapshots.householdId, householdId))
        .orderBy(desc(schema.energySnapshots.timestamp))
        .limit(limit);
    },

    async listRange(householdId: number, start: Date, end: Date) {
      return db
        .select()
        .from(schema.energySnapshots)
        .where(and(
          gte(schema.energySnapshots.timestamp, start),
          lte(schema.energySnapshots.timestamp, end),
          eq(schema.energySnapshots.householdId, householdId),
        ))
        .orderBy(schema.energySnapshots.timestamp);
    },

    async listOperatingIntervals(householdId: number, start: Date, end: Date) {
      return db.execute(
        sql`
          WITH ordered AS (
            SELECT
              *,
              lag(compressor_on) OVER (ORDER BY timestamp) AS previous_compressor,
              lag(upper_heating_element_on) OVER (ORDER BY timestamp) AS previous_upper,
              lag(lower_heating_element_on) OVER (ORDER BY timestamp) AS previous_lower
            FROM energy_snapshots
            WHERE household_id = ${householdId}
              AND timestamp >= ${start}
              AND timestamp <= ${end}
          )
          SELECT *
          FROM ordered
          WHERE previous_compressor IS NULL
             OR compressor_on IS DISTINCT FROM previous_compressor
             OR upper_heating_element_on IS DISTINCT FROM previous_upper
             OR lower_heating_element_on IS DISTINCT FROM previous_lower
          ORDER BY timestamp
        `,
      );
    },

    async listOperatingPeriods(householdId: number, start: Date, end: Date) {
      return db
        .select()
        .from(schema.operatingPeriods)
        .where(and(
          lte(schema.operatingPeriods.startDatetime, end),
          eq(schema.operatingPeriods.householdId, householdId),
          or(
            isNull(schema.operatingPeriods.endDatetime),
            gte(schema.operatingPeriods.endDatetime, start),
          ),
        ))
        .orderBy(schema.operatingPeriods.startDatetime);
    },
  };
}
