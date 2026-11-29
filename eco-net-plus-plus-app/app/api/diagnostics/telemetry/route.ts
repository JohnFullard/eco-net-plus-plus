import {
  createDatabase,
  createHouseholdRepository,
  createTelemetryRepository,
} from "@rheem/database";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const db = createDatabase();
    const scope = await createHouseholdRepository(db).ensureActiveScope();
    const telemetry = await createTelemetryRepository(db).getLatest(
      scope.householdId,
    );

    return NextResponse.json({ telemetry });
  } catch (error) {
    console.error("Failed to load diagnostics telemetry:", error);
    return NextResponse.json(
      { error: "Failed to load diagnostics telemetry" },
      { status: 500 },
    );
  }
}
