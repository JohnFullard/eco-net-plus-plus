CREATE TABLE "alerts" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	"alert_code" varchar(50) NOT NULL,
	"alert_message" text NOT NULL,
	"severity" varchar(20) NOT NULL,
	"is_resolved" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "device_telemetry" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"model" varchar(255),
	"serial_number" varchar(255),
	"firmware_version" varchar(50),
	"suction_temp" numeric(5, 2),
	"evaporator_temp" numeric(5, 2),
	"ambient_temp" numeric(5, 2),
	"upper_heating_element_total_runtime" integer,
	"lower_heating_element_total_runtime" integer,
	"fan_high_speed_runtime" integer,
	"fan_low_speed_runtime" integer,
	"last_updated" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "devices" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"name" varchar(255) NOT NULL,
	"serial_number" varchar(255) NOT NULL,
	"api_key" varchar(255) NOT NULL,
	"is_active" boolean DEFAULT true,
	"last_heartbeat" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "energy_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	"power_w" numeric(10, 2) NOT NULL,
	"current_a" numeric(8, 3) NOT NULL,
	"total_energy_kwh" numeric(15, 4) NOT NULL,
	"upper_heating_element_on" boolean NOT NULL,
	"lower_heating_element_on" boolean NOT NULL,
	"compressor_on" boolean NOT NULL,
	"upper_tank_temp" numeric(5, 2),
	"lower_tank_temp" numeric(5, 2)
);
--> statement-breakpoint
CREATE TABLE "households" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schedule_slots" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"name" varchar(100) NOT NULL,
	"start_time" varchar(5) NOT NULL,
	"end_time" varchar(5) NOT NULL,
	"temperature_setpoint" numeric(5, 2) NOT NULL,
	"mode" varchar(50) NOT NULL,
	"recurrence_days" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "state_changes" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	"component" varchar(50) NOT NULL,
	"new_state" boolean NOT NULL,
	"power_w" numeric(10, 2)
);
--> statement-breakpoint
CREATE TABLE "thermostat_state" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"mode" varchar(50) DEFAULT 'heat_pump' NOT NULL,
	"temperature_setpoint" numeric(5, 2) DEFAULT '120' NOT NULL,
	"current_upper_tank_temp" numeric(5, 2),
	"current_lower_tank_temp" numeric(5, 2),
	"upper_heating_element_on" boolean DEFAULT false,
	"lower_heating_element_on" boolean DEFAULT false,
	"compressor_on" boolean DEFAULT false,
	"current_power_w" numeric(10, 2) DEFAULT '0',
	"current_current_a" numeric(8, 3) DEFAULT '0',
	"last_updated" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"name" varchar(255),
	"role" varchar(50) DEFAULT 'member' NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vacation_schedule" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"departure_date" timestamp,
	"return_date" timestamp,
	"is_active" boolean DEFAULT false,
	"vacation_mode" varchar(50) DEFAULT 'low_power',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD CONSTRAINT "device_telemetry_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devices" ADD CONSTRAINT "devices_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "energy_snapshots" ADD CONSTRAINT "energy_snapshots_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_slots" ADD CONSTRAINT "schedule_slots_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "state_changes" ADD CONSTRAINT "state_changes_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thermostat_state" ADD CONSTRAINT "thermostat_state_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vacation_schedule" ADD CONSTRAINT "vacation_schedule_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "alerts_household_id_idx" ON "alerts" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "alerts_household_timestamp_idx" ON "alerts" USING btree ("household_id","timestamp");--> statement-breakpoint
CREATE UNIQUE INDEX "device_telemetry_household_id_idx" ON "device_telemetry" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "devices_household_id_idx" ON "devices" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "devices_api_key_idx" ON "devices" USING btree ("api_key");--> statement-breakpoint
CREATE INDEX "energy_snapshots_household_id_idx" ON "energy_snapshots" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "energy_snapshots_household_timestamp_idx" ON "energy_snapshots" USING btree ("household_id","timestamp");--> statement-breakpoint
CREATE INDEX "schedule_slots_household_id_idx" ON "schedule_slots" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "state_changes_household_id_idx" ON "state_changes" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "thermostat_state_household_id_idx" ON "thermostat_state" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_household_id_idx" ON "users" USING btree ("household_id");--> statement-breakpoint
CREATE UNIQUE INDEX "vacation_schedule_household_id_idx" ON "vacation_schedule" USING btree ("household_id");