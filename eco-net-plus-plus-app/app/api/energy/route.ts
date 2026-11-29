import {
  createDatabase,
  createEnergyRepository,
  createHouseholdRepository,
} from "@rheem/database";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  buildAggregateChart,
  buildCumulativeChart,
  buildOperatingBands,
  buildSummary,
  buildTimeline,
  calculateTotals,
  getRangeWindow,
  type Range,
} from "./energy-utils";

const rangeSchema = z.enum(["today", "week", "month"]);

export async function GET(request: NextRequest) {
  try {
    const parsedRange = rangeSchema.safeParse(
      request.nextUrl?.searchParams.get("range") ?? "today",
    );
    const range: Range = parsedRange.success ? parsedRange.data : "today";
    const { start, end } = getRangeWindow(range);

    const db = createDatabase();
    const scope = await createHouseholdRepository(db).ensureActiveScope();
    const energyRepository = createEnergyRepository(db);
    const snapshots = await energyRepository.listRange(
      scope.householdId,
      start,
      end,
    );
    const operatingPeriods = await energyRepository.listOperatingPeriods(
      scope.householdId,
      start,
      end,
    );

    const timeline = buildTimeline(snapshots, start);
    const bands = buildOperatingBands(operatingPeriods, start, end);
    const totals = calculateTotals(snapshots, start, end);
    const aggregateChart = buildAggregateChart(range, timeline, start, end);
    const cumulativeChart = buildCumulativeChart(
      aggregateChart,
      timeline,
      snapshots,
      start,
      end,
    );
    const summary = buildSummary(range, start, end, snapshots, bands);

    return NextResponse.json({
      range,
      start: start.toISOString(),
      end: end.toISOString(),
      chart: cumulativeChart,
      bands,
      summary,
      totals,
    });
  } catch (error) {
    console.error("Failed to load energy data:", error);
    return NextResponse.json(
      { error: "Failed to load energy data" },
      { status: 500 },
    );
  }
}
