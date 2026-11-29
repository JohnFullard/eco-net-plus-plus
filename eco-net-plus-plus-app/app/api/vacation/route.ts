import {
  createDatabase,
  createHouseholdRepository,
  createVacationRepository,
} from "@rheem/database";
import { NextResponse } from "next/server";
import { z } from "zod";

const vacationSchema = z.object({
  isActive: z.boolean(),
  departureDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  returnDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export async function GET() {
  try {
    const db = createDatabase();
    const scope = await createHouseholdRepository(db).ensureActiveScope();
    const plan = await createVacationRepository(db).get(scope.householdId);

    return NextResponse.json({ plan });
  } catch (error) {
    console.error("Failed to load vacation plan:", error);
    return NextResponse.json(
      { error: "Failed to load vacation plan" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = vacationSchema.parse(await request.json());
    const db = createDatabase();
    const scope = await createHouseholdRepository(db).ensureActiveScope();

    const plan = await createVacationRepository(db).upsertPlan(
      scope.householdId,
      {
        departureDate: body.departureDate
          ? new Date(`${body.departureDate}T12:00:00`)
          : undefined,
        returnDate: body.returnDate
          ? new Date(`${body.returnDate}T12:00:00`)
          : undefined,
        isActive: body.isActive,
        vacationMode: "low_power",
      },
    );

    const today = new Date().toISOString().slice(0, 10);
    const startImmediately =
      body.isActive && (!body.departureDate || body.departureDate <= today);

    if (startImmediately || !body.isActive) {
      const gatewayUrl =
        process.env.MQTT_GATEWAY_URL ?? "http://localhost:3002";

      if (body.isActive) {
        await fetch(`${gatewayUrl}/thermostat/mode`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "vacation" }),
          cache: "no-store",
        });
      } else {
        await fetch(`${gatewayUrl}/thermostat/mode`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "heatPump" }),
          cache: "no-store",
        });
      }
    }
    return NextResponse.json({ plan });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid vacation plan", issues: error.issues },
        { status: 400 },
      );
    }
    console.error("Failed to save vacation plan:", error);
    return NextResponse.json(
      { error: "Failed to save vacation plan" },
      { status: 500 },
    );
  }
}
