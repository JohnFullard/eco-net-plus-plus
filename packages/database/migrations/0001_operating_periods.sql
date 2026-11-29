CREATE TABLE "operating_periods" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"start_datetime" timestamp with time zone NOT NULL,
	"end_datetime" timestamp with time zone,
	"duration_seconds" integer DEFAULT 0 NOT NULL,
	"compressor_on" boolean NOT NULL,
	"upper_element_on" boolean NOT NULL,
	"lower_element_on" boolean NOT NULL,
	"start_energy_kwh" numeric(15, 4) NOT NULL,
	"end_energy_kwh" numeric(15, 4),
	"energy_consumed_kwh" numeric(15, 4) DEFAULT '0' NOT NULL,
	"start_snapshot_id" integer,
	"end_snapshot_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "alerts" ALTER COLUMN "timestamp" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "alerts" ALTER COLUMN "timestamp" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "device_telemetry" ALTER COLUMN "last_updated" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "device_telemetry" ALTER COLUMN "last_updated" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "devices" ALTER COLUMN "last_heartbeat" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "devices" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "devices" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "devices" ALTER COLUMN "updated_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "devices" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "energy_snapshots" ALTER COLUMN "timestamp" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "energy_snapshots" ALTER COLUMN "timestamp" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "households" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "households" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "households" ALTER COLUMN "updated_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "households" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "schedule_slots" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "schedule_slots" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "schedule_slots" ALTER COLUMN "updated_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "schedule_slots" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "state_changes" ALTER COLUMN "timestamp" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "state_changes" ALTER COLUMN "timestamp" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "thermostat_state" ALTER COLUMN "last_updated" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "thermostat_state" ALTER COLUMN "last_updated" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "vacation_schedule" ALTER COLUMN "departure_date" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "vacation_schedule" ALTER COLUMN "return_date" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "vacation_schedule" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "vacation_schedule" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "vacation_schedule" ALTER COLUMN "updated_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "vacation_schedule" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD COLUMN IF NOT EXISTS "compressor_runtime" integer;--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD COLUMN IF NOT EXISTS "discharge_temp" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD COLUMN IF NOT EXISTS "expansion_valve_position" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD COLUMN IF NOT EXISTS "wifi_signal_dbm" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD COLUMN IF NOT EXISTS "fan_speed" varchar(20);--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD COLUMN IF NOT EXISTS "unit_type" varchar(50);--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD COLUMN IF NOT EXISTS "beep_on_alarm" boolean;--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD COLUMN IF NOT EXISTS "screen_adjustment_lock" boolean;--> statement-breakpoint
ALTER TABLE "device_telemetry" ADD COLUMN IF NOT EXISTS "screen_unit_celsius" boolean;--> statement-breakpoint
ALTER TABLE "thermostat_state" ADD COLUMN IF NOT EXISTS "hot_water_available" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "thermostat_state" ADD COLUMN IF NOT EXISTS "climate_mode" varchar(20);--> statement-breakpoint
ALTER TABLE "thermostat_state" ADD COLUMN IF NOT EXISTS "climate_preset" varchar(50);--> statement-breakpoint
ALTER TABLE "thermostat_state" ADD COLUMN IF NOT EXISTS "climate_action" varchar(20);--> statement-breakpoint
ALTER TABLE "thermostat_state" ADD COLUMN IF NOT EXISTS "current_tank_temp" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "thermostat_state" ADD COLUMN IF NOT EXISTS "vacation_state" varchar(20);--> statement-breakpoint
ALTER TABLE "operating_periods" ADD CONSTRAINT "operating_periods_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operating_periods" ADD CONSTRAINT "operating_periods_start_snapshot_id_energy_snapshots_id_fk" FOREIGN KEY ("start_snapshot_id") REFERENCES "public"."energy_snapshots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operating_periods" ADD CONSTRAINT "operating_periods_end_snapshot_id_energy_snapshots_id_fk" FOREIGN KEY ("end_snapshot_id") REFERENCES "public"."energy_snapshots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "operating_periods_household_id_idx" ON "operating_periods" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "operating_periods_household_start_idx" ON "operating_periods" USING btree ("household_id","start_datetime");

--> statement-breakpoint
WITH ordered AS (
	SELECT
		s.*,
		LAG(s.compressor_on) OVER household AS previous_compressor,
		LAG(s.upper_heating_element_on) OVER household AS previous_upper,
		LAG(s.lower_heating_element_on) OVER household AS previous_lower,
		LEAD(s.timestamp) OVER household AS next_timestamp,
		LEAD(s.id) OVER household AS next_id,
		LEAD(s.total_energy_kwh) OVER household AS next_energy_kwh
	FROM "energy_snapshots" s
	WINDOW household AS (PARTITION BY s.household_id ORDER BY s.timestamp, s.id)
),
changed AS (
	SELECT
		*,
		CASE
			WHEN previous_compressor IS NULL
				OR compressor_on IS DISTINCT FROM previous_compressor
				OR upper_heating_element_on IS DISTINCT FROM previous_upper
				OR lower_heating_element_on IS DISTINCT FROM previous_lower
			THEN 1 ELSE 0
		END AS changed
	FROM ordered
),
grouped AS (
	SELECT
		*,
		SUM(changed) OVER (
			PARTITION BY household_id
			ORDER BY timestamp, id
			ROWS UNBOUNDED PRECEDING
		) AS period_group
	FROM changed
),
periods AS (
	SELECT
		household_id,
		compressor_on,
		upper_heating_element_on,
		lower_heating_element_on,
		MIN(timestamp) AS start_datetime,
		(ARRAY_AGG(id ORDER BY timestamp, id))[1] AS start_snapshot_id,
		(ARRAY_AGG(total_energy_kwh ORDER BY timestamp, id))[1] AS start_energy_kwh,
		MAX(timestamp) AS last_timestamp,
		(ARRAY_AGG(id ORDER BY timestamp DESC, id DESC))[1] AS last_snapshot_id,
		period_group
	FROM grouped
	GROUP BY household_id, period_group, compressor_on, upper_heating_element_on, lower_heating_element_on
)
INSERT INTO "operating_periods" (
	"household_id",
	"start_datetime",
	"end_datetime",
	"duration_seconds",
	"compressor_on",
	"upper_element_on",
	"lower_element_on",
	"start_energy_kwh",
	"end_energy_kwh",
	"energy_consumed_kwh",
	"start_snapshot_id",
	"end_snapshot_id",
	"created_at",
	"updated_at"
)
SELECT
	p.household_id,
	p.start_datetime,
	next_row.next_timestamp,
	CASE
		WHEN next_row.next_timestamp IS NULL THEN EXTRACT(EPOCH FROM (p.last_timestamp - p.start_datetime))::integer
		ELSE EXTRACT(EPOCH FROM (next_row.next_timestamp - p.start_datetime))::integer
	END,
	p.compressor_on,
	p.upper_heating_element_on,
	p.lower_heating_element_on,
	p.start_energy_kwh,
	next_row.next_energy_kwh,
	GREATEST(
		0,
		COALESCE(next_row.next_energy_kwh, p.start_energy_kwh) - p.start_energy_kwh
	),
	p.start_snapshot_id,
	CASE WHEN next_row.next_timestamp IS NULL THEN p.last_snapshot_id ELSE next_row.next_id END,
	p.start_datetime,
	COALESCE(next_row.next_timestamp, p.last_timestamp)
FROM periods p
LEFT JOIN LATERAL (
	SELECT
		o.next_timestamp,
		o.next_id,
		o.next_energy_kwh
	FROM grouped o
	WHERE o.household_id = p.household_id
		AND o.period_group = p.period_group
		AND o.timestamp = p.last_timestamp
	LIMIT 1
) next_row ON true;