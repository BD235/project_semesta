import { relations } from "drizzle-orm";
import {
  bigint,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const planTier = pgEnum("plan_tier", [
  "developer",
  "startup",
  "enterprise",
]);

export const queryStatus = pgEnum("query_status", [
  "success",
  "error",
  "timeout",
]);

export interface QueryPlanNode {
  readonly nodeType: string;
  readonly relationName?: string;
  readonly actualTimeMs: number;
  readonly rowsExamined: number;
  readonly children?: ReadonlyArray<QueryPlanNode>;
}

export interface QueryPlan {
  readonly planningTimeMs: number;
  readonly executionTimeMs: number;
  readonly buffersHit: number;
  readonly buffersRead: number;
  readonly root: QueryPlanNode;
}

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 320 }).notNull(),
    displayName: varchar("display_name", { length: 120 }).notNull(),
    apiKeyHash: text("api_key_hash").notNull(),
    plan: planTier("plan").notNull().default("developer"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      precision: 3,
    })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      precision: 3,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("users_email_uidx").on(table.email),
    index("users_plan_created_idx").on(table.plan, table.createdAt),
  ],
);

export const metrics = pgTable(
  "metrics",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    recordedAt: timestamp("recorded_at", {
      withTimezone: true,
      precision: 3,
    })
      .notNull()
      .defaultNow(),
    p50LatencyMs: doublePrecision("p50_latency_ms").notNull(),
    p99LatencyMs: doublePrecision("p99_latency_ms").notNull(),
    queriesPerSecond: integer("queries_per_second").notNull(),
    cpuUtilization: doublePrecision("cpu_utilization").notNull(),
    lockContention: integer("lock_contention").notNull().default(0),
    cacheHitRate: doublePrecision("cache_hit_rate").notNull(),
  },
  (table) => [
    index("metrics_user_recorded_idx").on(table.userId, table.recordedAt),
    index("metrics_recorded_at_brin_idx").using("brin", table.recordedAt),
  ],
);

export const queryLogs = pgTable(
  "query_logs",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fingerprint: varchar("fingerprint", { length: 64 }).notNull(),
    statement: text("statement").notNull(),
    status: queryStatus("status").notNull(),
    durationMs: doublePrecision("duration_ms").notNull(),
    rowsExamined: bigint("rows_examined", { mode: "number" })
      .notNull()
      .default(0),
    rowsReturned: bigint("rows_returned", { mode: "number" })
      .notNull()
      .default(0),
    plan: jsonb("plan").$type<QueryPlan>().notNull(),
    recommendation: text("recommendation"),
    occurredAt: timestamp("occurred_at", {
      withTimezone: true,
      precision: 3,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("query_logs_user_occurred_idx").on(table.userId, table.occurredAt),
    index("query_logs_fingerprint_occurred_idx").on(
      table.fingerprint,
      table.occurredAt,
    ),
    index("query_logs_status_duration_idx").on(
      table.status,
      table.durationMs,
    ),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  metrics: many(metrics),
  queryLogs: many(queryLogs),
}));

export const metricsRelations = relations(metrics, ({ one }) => ({
  user: one(users, {
    fields: [metrics.userId],
    references: [users.id],
  }),
}));

export const queryLogsRelations = relations(queryLogs, ({ one }) => ({
  user: one(users, {
    fields: [queryLogs.userId],
    references: [users.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Metric = typeof metrics.$inferSelect;
export type NewMetric = typeof metrics.$inferInsert;
export type QueryLog = typeof queryLogs.$inferSelect;
export type NewQueryLog = typeof queryLogs.$inferInsert;
