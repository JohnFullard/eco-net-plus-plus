import { Suspense } from "react";
import DiagnosticsView from "./DiagnosticsView";
import {
  createDatabase,
  createHouseholdRepository,
  createDeviceRepository,
  createTelemetryRepository,
} from "@rheem/database";

export default function DiagnosticsPage() {
  return (
    <Suspense fallback={<DiagnosticsView />}>
      <DatabaseDiagnosticsView />
    </Suspense>
  );
}

async function DatabaseDiagnosticsView() {
  const db = createDatabase();
  const scope = await createHouseholdRepository(db).ensureActiveScope();
  const deviceName = await createDeviceRepository(db).getDeviceName(
    scope.householdId,
  );
  const telemetry = await createTelemetryRepository(db).getLatest(
    scope.householdId,
  );

  return (
    <DiagnosticsView
      initialDeviceName={deviceName}
      initialTelemetry={telemetry}
    />
  );
}
