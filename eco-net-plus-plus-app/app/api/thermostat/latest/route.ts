import {
  createDatabase,
  createHouseholdRepository,
  createThermostatRepository,
} from "@rheem/database";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const db = createDatabase();
    const scope = await createHouseholdRepository(db).ensureActiveScope();
    const thermostat = await createThermostatRepository(db).getLatest(
      scope.householdId,
    );

    return NextResponse.json({ thermostat });
  } catch (error) {
    console.error("Failed to load latest thermostat state:", error);
    return NextResponse.json(
      { error: "Failed to load latest thermostat state" },
      { status: 500 },
    );
  }
}
