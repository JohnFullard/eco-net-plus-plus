import { NextResponse } from "next/server";
import { z } from "zod";

const controlSchema = z
  .object({
    temperatureF: z.number().min(50).max(140).optional(),
    mode: z
      .enum([
        "off",
        "vacation",
        "energySaver",
        "highDemand",
        "electric",
        "heatPump",
      ])
      .optional(),
  })
  .refine(
    (value) => value.temperatureF !== undefined || value.mode !== undefined,
    { message: "temperatureF or mode is required" },
  );

export async function POST(request: Request) {
  try {
    const parsed = controlSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid thermostat control",
        },
        { status: 400 },
      );
    }

    const gatewayUrl = process.env.MQTT_GATEWAY_URL ?? "http://localhost:3002";
    const actions: Promise<Response>[] = [];

    if (parsed.data.temperatureF !== undefined) {
      actions.push(
        fetch(`${gatewayUrl}/thermostat/setpoint`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ temperatureF: parsed.data.temperatureF }),
          cache: "no-store",
        }),
      );
    }

    if (parsed.data.mode !== undefined) {
      actions.push(
        fetch(`${gatewayUrl}/thermostat/mode`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: parsed.data.mode }),
          cache: "no-store",
        }),
      );
    }

    const responses = await Promise.all(actions);
    for (const response of responses) {
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        return NextResponse.json(
          { error: body?.error ?? "MQTT command failed" },
          { status: response.status === 502 ? 502 : 500 },
        );
      }
    }

    return NextResponse.json({ published: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "MQTT gateway unavailable",
      },
      { status: 502 },
    );
  }
}
