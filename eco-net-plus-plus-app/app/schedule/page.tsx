import { Suspense } from "react";
import ScheduleView from "./ScheduleView";
import {
  createDatabase,
  createHouseholdRepository,
  createScheduleRepository,
} from "@rheem/database";

export default function SchedulePage() {
  return (
    <Suspense fallback={<ScheduleView />}>
      <DatabaseScheduleView />
    </Suspense>
  );
}

async function DatabaseScheduleView() {
  const db = createDatabase();
  const scope = await createHouseholdRepository(db).ensureActiveScope();
  const schedule = await createScheduleRepository(db).list(scope.householdId);

  return (
    <ScheduleView
      initialSlots={schedule.map((slot) => ({
        id: slot.id,
        name: slot.name,
        startTime: slot.startTime,
        endTime: slot.endTime,
        temperatureSetpoint: Number(slot.temperatureSetpoint),
        mode: slot.mode,
        recurrenceDays: Array.isArray(slot.recurrenceDays)
          ? slot.recurrenceDays as number[]
          : [],
        isActive: slot.isActive ?? false,
      }))}
    />
  );
}
