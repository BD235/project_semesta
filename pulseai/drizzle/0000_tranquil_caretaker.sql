CREATE TYPE "public"."plan_tier" AS ENUM('developer', 'startup', 'enterprise');--> statement-breakpoint
CREATE TYPE "public"."query_status" AS ENUM('success', 'error', 'timeout');--> statement-breakpoint
CREATE TABLE "metrics" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "metrics_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"recorded_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"p50_latency_ms" double precision NOT NULL,
	"p99_latency_ms" double precision NOT NULL,
	"queries_per_second" integer NOT NULL,
	"cpu_utilization" double precision NOT NULL,
	"lock_contention" integer DEFAULT 0 NOT NULL,
	"cache_hit_rate" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "query_logs" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "query_logs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"fingerprint" varchar(64) NOT NULL,
	"statement" text NOT NULL,
	"status" "query_status" NOT NULL,
	"duration_ms" double precision NOT NULL,
	"rows_examined" bigint DEFAULT 0 NOT NULL,
	"rows_returned" bigint DEFAULT 0 NOT NULL,
	"plan" jsonb NOT NULL,
	"recommendation" text,
	"occurred_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(320) NOT NULL,
	"display_name" varchar(120) NOT NULL,
	"api_key_hash" text NOT NULL,
	"plan" "plan_tier" DEFAULT 'developer' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "metrics" ADD CONSTRAINT "metrics_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_logs" ADD CONSTRAINT "query_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "metrics_user_recorded_idx" ON "metrics" USING btree ("user_id","recorded_at");--> statement-breakpoint
CREATE INDEX "metrics_recorded_at_brin_idx" ON "metrics" USING brin ("recorded_at");--> statement-breakpoint
CREATE INDEX "query_logs_user_occurred_idx" ON "query_logs" USING btree ("user_id","occurred_at");--> statement-breakpoint
CREATE INDEX "query_logs_fingerprint_occurred_idx" ON "query_logs" USING btree ("fingerprint","occurred_at");--> statement-breakpoint
CREATE INDEX "query_logs_status_duration_idx" ON "query_logs" USING btree ("status","duration_ms");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_uidx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_plan_created_idx" ON "users" USING btree ("plan","created_at");