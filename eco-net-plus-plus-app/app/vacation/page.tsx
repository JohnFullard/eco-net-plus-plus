import { Suspense } from "react";
import VacationView from "./VacationView";
import {
  createDatabase,
  createHouseholdRepository,
  createVacationRepository,
} from "@rheem/database";

export default function VacationPage() {
  return (
    <Suspense fallback={<VacationView />}>
      <DatabaseVacationView />
    </Suspense>
  );
}

async function DatabaseVacationView() {
  const db = createDatabase();
  const scope = await createHouseholdRepository(db).ensureActiveScope();
  const plan = await createVacationRepository(db).get(scope.householdId);
  const now = new Date();
  const initialToday = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  return (
    <VacationView
      initialEnabled={plan?.isActive ?? false}
      initialDepartureDate={
        plan?.departureDate ? plan.departureDate.toISOString().slice(0, 10) : ""
      }
      initialReturnDate={
        plan?.returnDate ? plan.returnDate.toISOString().slice(0, 10) : ""
      }
      initialToday={initialToday}
    />
  );
}
