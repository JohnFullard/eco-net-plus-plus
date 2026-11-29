CREATE TABLE "scheduler_executions" (
	"id" serial PRIMARY KEY NOT NULL,
	"household_id" integer NOT NULL,
	"execution_key" varchar(255) NOT NULL,
	"action" varchar(50) NOT NULL,
	"executed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scheduler_executions" ADD CONSTRAINT "scheduler_executions_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "scheduler_executions_household_key_idx" ON "scheduler_executions" USING btree ("household_id","execution_key");