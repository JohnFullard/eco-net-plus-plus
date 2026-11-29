import {
  pgTable,
  serial,
  varchar,
  timestamp,
  boolean,
  integer,
  decimal,
  jsonb,
  text,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

// Households - multiple users share one household
export const households = pgTable(
  "households",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(), // e.g., "John's House"
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  }
);

// Users table - now linked to households
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    name: varchar("name", { length: 255 }),
    role: varchar("role", { length: 50 }).notNull().default("member"), // "admin", "member"
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    index("users_household_id_idx").on(table.householdId),
  ]
);

// Devices - one per household for MVP
export const devices = pgTable(
  "devices",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(), // e.g., "Water Heater"
    serialNumber: varchar("serial_number", { length: 255 }).notNull(),
    apiKey: varchar("api_key", { length: 255 }).notNull(), // Secret token for ESP32
    isActive: boolean("is_active").default(true),
    lastHeartbeat: timestamp("last_heartbeat", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("devices_household_id_idx").on(table.householdId), // One device per household
    uniqueIndex("devices_api_key_idx").on(table.apiKey),
  ]
);

// Schedule slots - per household
export const scheduleSlots = pgTable(
  "schedule_slots",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(), // "Morning", "Afternoon", etc.
    startTime: varchar("start_time", { length: 5 }).notNull(), // "06:00"
    endTime: varchar("end_time", { length: 5 }).notNull(), // "09:00"
    temperatureSetpoint: decimal("temperature_setpoint", { precision: 5, scale: 2 }).notNull(),
    mode: varchar("mode", { length: 50 }).notNull(), // "heat_pump", "electric", "hybrid", "standby"
    recurrenceDays: jsonb("recurrence_days").notNull().default([]), // [0,1,2,3,4,5,6]
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("schedule_slots_household_id_idx").on(table.householdId),
  ]
);

// Vacation schedule - per household
export const vacationSchedule = pgTable(
  "vacation_schedule",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    departureDate: timestamp("departure_date", { withTimezone: true }),
    returnDate: timestamp("return_date", { withTimezone: true }),
    isActive: boolean("is_active").default(false),
    vacationMode: varchar("vacation_mode", { length: 50 }).default("low_power"), // "low_power", "off", "standby"
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("vacation_schedule_household_id_idx").on(table.householdId),
  ]
);

// Scheduler execution ledger - prevents duplicate minute/state transitions
export const schedulerExecutions = pgTable(
  "scheduler_executions",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    executionKey: varchar("execution_key", { length: 255 }).notNull(),
    action: varchar("action", { length: 50 }).notNull(),
    executedAt: timestamp("executed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("scheduler_executions_household_key_idx").on(
      table.householdId,
      table.executionKey,
    ),
  ]
);

// Thermostat state - per household
export const thermostatState = pgTable(
  "thermostat_state",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    mode: varchar("mode", { length: 50 }).notNull().default("heat_pump"),
    temperatureSetpoint: decimal("temperature_setpoint", { precision: 5, scale: 2 })
      .notNull()
      .default("120"),
    currentUpperTankTemp: decimal("current_upper_tank_temp", { precision: 5, scale: 2 }),
    currentLowerTankTemp: decimal("current_lower_tank_temp", { precision: 5, scale: 2 }),
    upperHeatingElementOn: boolean("upper_heating_element_on").default(false),
    lowerHeatingElementOn: boolean("lower_heating_element_on").default(false),
    compressorOn: boolean("compressor_on").default(false),
    hotWaterAvailable: decimal("hot_water_available", { precision: 5, scale: 2 }),
    climateMode: varchar("climate_mode", { length: 20 }),
    climatePreset: varchar("climate_preset", { length: 50 }),
    climateAction: varchar("climate_action", { length: 20 }),
    currentTankTemp: decimal("current_tank_temp", { precision: 5, scale: 2 }),
    vacationState: varchar("vacation_state", { length: 20 }),
    currentPowerW: decimal("current_power_w", { precision: 10, scale: 2 }).default("0"),
    currentCurrentA: decimal("current_current_a", { precision: 8, scale: 3 }).default("0"),
    lastUpdated: timestamp("last_updated", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("thermostat_state_household_id_idx").on(table.householdId),
  ]
);

// Energy snapshots - 5-minute intervals per household
export const energySnapshots = pgTable(
  "energy_snapshots",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
    powerW: decimal("power_w", { precision: 10, scale: 2 }).notNull(),
    currentA: decimal("current_a", { precision: 8, scale: 3 }).notNull(),
    totalEnergyKwh: decimal("total_energy_kwh", { precision: 15, scale: 4 }).notNull(),
    upperHeatingElementOn: boolean("upper_heating_element_on").notNull(),
    lowerHeatingElementOn: boolean("lower_heating_element_on").notNull(),
    compressorOn: boolean("compressor_on").notNull(),
    upperTankTemp: decimal("upper_tank_temp", { precision: 5, scale: 2 }),
    lowerTankTemp: decimal("lower_tank_temp", { precision: 5, scale: 2 }),
  },
  (table) => [
    index("energy_snapshots_household_id_idx").on(table.householdId),
    index("energy_snapshots_household_timestamp_idx").on(table.householdId, table.timestamp),
  ]
);

// Operating periods - contiguous chunks of identical heating state
export const operatingPeriods = pgTable(
  "operating_periods",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    startDatetime: timestamp("start_datetime", { withTimezone: true }).notNull(),
    endDatetime: timestamp("end_datetime", { withTimezone: true }),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    compressorOn: boolean("compressor_on").notNull(),
    upperElementOn: boolean("upper_element_on").notNull(),
    lowerElementOn: boolean("lower_element_on").notNull(),
    startEnergyKwh: decimal("start_energy_kwh", { precision: 15, scale: 4 }).notNull(),
    endEnergyKwh: decimal("end_energy_kwh", { precision: 15, scale: 4 }),
    energyConsumedKwh: decimal("energy_consumed_kwh", { precision: 15, scale: 4 }).notNull().default("0"),
    startSnapshotId: integer("start_snapshot_id")
      .references(() => energySnapshots.id, { onDelete: "set null" }),
    endSnapshotId: integer("end_snapshot_id")
      .references(() => energySnapshots.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("operating_periods_household_id_idx").on(table.householdId),
    index("operating_periods_household_start_idx").on(table.householdId, table.startDatetime),
  ]
);

// State changes - per household
export const stateChanges = pgTable(
  "state_changes",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
    component: varchar("component", { length: 50 }).notNull(), // "compressor", "upper_heating", "lower_heating"
    newState: boolean("new_state").notNull(),
    powerW: decimal("power_w", { precision: 10, scale: 2 }),
  },
  (table) => [
    index("state_changes_household_id_idx").on(table.householdId),
  ]
);

// Device telemetry - per household
export const deviceTelemetry = pgTable(
  "device_telemetry",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    model: varchar("model", { length: 255 }),
    serialNumber: varchar("serial_number", { length: 255 }),
    firmwareVersion: varchar("firmware_version", { length: 50 }),
    suctionTemp: decimal("suction_temp", { precision: 5, scale: 2 }),
    evaporatorTemp: decimal("evaporator_temp", { precision: 5, scale: 2 }),
    ambientTemp: decimal("ambient_temp", { precision: 5, scale: 2 }),
    upperHeatingElementTotalRuntime: integer("upper_heating_element_total_runtime"),
    lowerHeatingElementTotalRuntime: integer("lower_heating_element_total_runtime"),
    fanHighSpeedRuntime: integer("fan_high_speed_runtime"),
    fanLowSpeedRuntime: integer("fan_low_speed_runtime"),
    compressorRuntime: integer("compressor_runtime"),
    dischargeTemp: decimal("discharge_temp", { precision: 5, scale: 2 }),
    expansionValvePosition: decimal("expansion_valve_position", { precision: 5, scale: 2 }),
    wifiSignalDbm: decimal("wifi_signal_dbm", { precision: 5, scale: 2 }),
    fanSpeed: varchar("fan_speed", { length: 20 }),
    unitType: varchar("unit_type", { length: 50 }),
    beepOnAlarm: boolean("beep_on_alarm"),
    screenAdjustmentLock: boolean("screen_adjustment_lock"),
    screenUnitCelsius: boolean("screen_unit_celsius"),
    lastUpdated: timestamp("last_updated", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("device_telemetry_household_id_idx").on(table.householdId),
  ]
);

// Alerts - all history per household
export const alerts = pgTable(
  "alerts",
  {
    id: serial("id").primaryKey(),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
    alertCode: varchar("alert_code", { length: 50 }).notNull(),
    alertMessage: text("alert_message").notNull(),
    severity: varchar("severity", { length: 20 }).notNull(), // "error", "warning", "info"
    isResolved: boolean("is_resolved").default(false),
  },
  (table) => [
    index("alerts_household_id_idx").on(table.householdId),
    index("alerts_household_timestamp_idx").on(table.householdId, table.timestamp),
  ]
);
