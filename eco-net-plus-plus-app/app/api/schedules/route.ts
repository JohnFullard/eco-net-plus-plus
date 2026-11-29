import {
  createDatabase,
  createHouseholdRepository,
  createScheduleRepository,
} from "@rheem/database";
import { NextResponse } from "next/server";
import { z } from "zod";

const slotSchema = z.object({
  name: z.string().min(1),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  temperatureSetpoint: z.number().min(50).max(150),
  mode: z.enum([
    "off",
    "vacation",
    "energySaver",
    "highDemand",
    "electric",
    "heatPump",
  ]),
  recurrenceDays: z.array(z.number().int().min(0).max(6)).min(1),
  isActive: z.boolean(),
});

const scheduleSchema = z.object({
  enabled: z.boolean(),
  slots: z.array(slotSchema),
});

export async function GET() {
  try {
    const db = createDatabase();
    const scope = await createHouseholdRepository(db).ensureActiveScope();
    const schedule = await createScheduleRepository(db).list(scope.householdId);

    return NextResponse.json({ schedule });
  } catch (error) {
    console.error("Failed to load schedule:", error);
    return NextResponse.json(
      { error: "Failed to load schedule" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = scheduleSchema.parse(await request.json());
    const db = createDatabase();
    const scope = await createHouseholdRepository(db).ensureActiveScope();
    const schedules = createScheduleRepository(db);
    const existing = await schedules.list(scope.householdId);

    for (const slot of existing) {
      await schedules.remove(scope.householdId, slot.id);
    }

    const created = [];
    for (const slot of body.slots) {
      created.push(
        await schedules.create(scope.householdId, {
          ...slot,
          isActive: body.enabled,
        }),
      );
    }

    return NextResponse.json({ schedule: created });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid schedule", issues: error.issues },
        { status: 400 },
      );
    }
    console.error("Failed to save schedule:", error);
    return NextResponse.json(
      { error: "Failed to save schedule" },
      { status: 500 },
    );
  }
}
