import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { closeDatabase, db } from "./client";
import {
  metrics,
  queryLogs,
  users,
  type NewMetric,
  type NewQueryLog,
  type QueryPlan,
} from "./schema";

const DEMO_EMAIL = "architect@pulseai.dev";
const DEMO_API_KEY = "pulse_demo_01HQZK4M8YV6N3R2J5T7X9C0LA";
const MINUTE = 60_000;
const METRIC_POINTS = 72;

interface QuerySample {
  readonly statement: string;
  readonly plan: QueryPlan;
  readonly recommendation: string | null;
}

const QUERY_SAMPLES: ReadonlyArray<QuerySample> = [
  {
    statement:
      "SELECT u.email, count(q.id) AS query_count FROM users u JOIN query_logs q ON q.user_id = u.id WHERE q.occurred_at > now() - interval '7 days' AND q.status = 'error' GROUP BY u.email ORDER BY query_count DESC LIMIT 25",
    recommendation:
      "CREATE INDEX CONCURRENTLY query_logs_status_occurred_user_idx ON query_logs (status, occurred_at, user_id)",
    plan: {
      planningTimeMs: 1.82,
      executionTimeMs: 412.8,
      buffersHit: 18_402,
      buffersRead: 41_918,
      root: {
        nodeType: "Limit",
        actualTimeMs: 412.8,
        rowsExamined: 25,
        children: [
          {
            nodeType: "HashAggregate",
            actualTimeMs: 412.6,
            rowsExamined: 1_244_890,
            children: [
              {
                nodeType: "Hash Join",
                relationName: "query_logs",
                actualTimeMs: 381.4,
                rowsExamined: 1_244_890,
              },
            ],
          },
        ],
      },
    },
  },
  {
    statement:
      "SELECT date_trunc('hour', recorded_at) AS bucket, avg(p99_latency_ms) FROM metrics WHERE user_id = $1 AND recorded_at > now() - interval '24 hours' GROUP BY bucket ORDER BY bucket",
    recommendation:
      "CREATE INDEX CONCURRENTLY metrics_user_recorded_brin_idx ON metrics USING brin (user_id, recorded_at)",
    plan: {
      planningTimeMs: 0.94,
      executionTimeMs: 287.3,
      buffersHit: 8_214,
      buffersRead: 24_028,
      root: {
        nodeType: "Sort",
        actualTimeMs: 287.3,
        rowsExamined: 864_000,
        children: [
          {
            nodeType: "Seq Scan",
            relationName: "metrics",
            actualTimeMs: 249.8,
            rowsExamined: 864_000,
          },
        ],
      },
    },
  },
  {
    statement:
      "UPDATE users SET updated_at = now() WHERE id = $1 RETURNING id, plan",
    recommendation: null,
    plan: {
      planningTimeMs: 0.28,
      executionTimeMs: 0.71,
      buffersHit: 4,
      buffersRead: 0,
      root: {
        nodeType: "Update on users",
        relationName: "users",
        actualTimeMs: 0.71,
        rowsExamined: 1,
      },
    },
  },
  {
    statement:
      "SELECT fingerprint, max(duration_ms) AS worst, count(*) FROM query_logs WHERE occurred_at > now() - interval '1 hour' GROUP BY fingerprint HAVING count(*) > 50 ORDER BY worst DESC LIMIT 20",
    recommendation:
      "ANALYZE query_logs (fingerprint, duration_ms) and clamp the plan cache after the next deploy",
    plan: {
      planningTimeMs: 2.13,
      executionTimeMs: 604.1,
      buffersHit: 21_031,
      buffersRead: 62_440,
      root: {
        nodeType: "HashAggregate",
        actualTimeMs: 604.1,
        rowsExamined: 2_184_000,
        children: [
          {
            nodeType: "Index Scan",
            relationName: "query_logs",
            actualTimeMs: 512.7,
            rowsExamined: 2_184_000,
          },
        ],
      },
    },
  },
  {
    statement:
      "SELECT id, email FROM users WHERE plan = 'startup' AND is_active = true ORDER BY created_at DESC LIMIT 100",
    recommendation:
      "CREATE INDEX CONCURRENTLY users_plan_active_created_idx ON users (plan, is_active, created_at DESC)",
    plan: {
      planningTimeMs: 0.51,
      executionTimeMs: 19.4,
      buffersHit: 212,
      buffersRead: 18,
      root: {
        nodeType: "Sort",
        actualTimeMs: 19.4,
        rowsExamined: 12_402,
        children: [
          {
            nodeType: "Seq Scan",
            relationName: "users",
            actualTimeMs: 8.1,
            rowsExamined: 12_402,
          },
        ],
      },
    },
  },
];

const STATUS_ROTATION: ReadonlyArray<NewQueryLog["status"]> = [
  "success",
  "success",
  "success",
  "success",
  "error",
  "success",
  "timeout",
  "success",
];

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

function sampleAt<T>(values: ReadonlyArray<T>, index: number): T {
  const value = values[index % values.length];
  if (value === undefined) {
    throw new Error("Cannot sample from an empty collection.");
  }
  return value;
}

function buildMetrics(
  userId: string,
  now: number,
): ReadonlyArray<NewMetric> {
  const random = createRng(20_261_115);
  return Array.from({ length: METRIC_POINTS }, (_, index) => {
    const wave = Math.sin(index / 6) * 0.16 + Math.sin(index / 13) * 0.09;
    const noise = (random() - 0.5) * 0.06;
    const utilization = Math.min(0.94, Math.max(0.28, 0.54 + wave + noise));
    const p50 = 3.4 + utilization * 2.8 + random() * 0.8;
    const p99 = p50 * (8.5 + random() * 3.2);
    return {
      userId,
      recordedAt: new Date(now - (METRIC_POINTS - index) * 5 * MINUTE),
      p50LatencyMs: Number(p50.toFixed(2)),
      p99LatencyMs: Number(p99.toFixed(2)),
      queriesPerSecond: Math.round(7_800 + utilization * 6_400 + random() * 600),
      cpuUtilization: Number(utilization.toFixed(3)),
      lockContention: Math.round(random() * 4),
      cacheHitRate: Number((0.982 + random() * 0.014).toFixed(4)),
    };
  });
}

function buildQueryLogs(
  userId: string,
  now: number,
): ReadonlyArray<NewQueryLog> {
  const random = createRng(7_311_204);
  return Array.from({ length: 36 }, (_, index) => {
    const sample = sampleAt(QUERY_SAMPLES, index);
    const status = sampleAt(STATUS_ROTATION, index);
    const baseDuration =
      status === "timeout" ? 1_200 : sample.plan.executionTimeMs;
    return {
      userId,
      fingerprint: createHash("sha256")
        .update(sample.statement)
        .digest("hex")
        .slice(0, 64),
      statement: sample.statement,
      status,
      durationMs: Number((baseDuration * (0.82 + random() * 0.32)).toFixed(2)),
      rowsExamined: sample.plan.root.rowsExamined,
      rowsReturned: Math.max(1, Math.round(sample.plan.root.rowsExamined * 0.01)),
      plan: sample.plan,
      recommendation: sample.recommendation,
      occurredAt: new Date(now - (index * 17 + Math.round(random() * 9)) * MINUTE),
    };
  });
}

async function seed(): Promise<void> {
  const now = Date.now();
  const apiKeyHash = createHash("sha256").update(DEMO_API_KEY).digest("hex");

  const result = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        email: DEMO_EMAIL,
        displayName: "Avery Kestrel",
        apiKeyHash,
        plan: "enterprise",
        isActive: true,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          displayName: "Avery Kestrel",
          apiKeyHash,
          plan: "enterprise",
          isActive: true,
          updatedAt: new Date(now),
        },
      })
      .returning({ id: users.id });

    if (!user) {
      throw new Error("Demo user upsert returned no rows.");
    }

    await tx.delete(metrics).where(eq(metrics.userId, user.id));
    await tx.delete(queryLogs).where(eq(queryLogs.userId, user.id));

    const metricRows = buildMetrics(user.id, now);
    const queryRows = buildQueryLogs(user.id, now);

    await tx.insert(metrics).values([...metricRows]);
    await tx.insert(queryLogs).values([...queryRows]);

    return { user, metricCount: metricRows.length, queryCount: queryRows.length };
  });

  const seededUser = await db.query.users.findFirst({
    where: eq(users.email, DEMO_EMAIL),
    columns: { id: true, email: true, plan: true },
    with: {
      metrics: {
        columns: { recordedAt: true, p99LatencyMs: true },
        orderBy: (table, { desc }) => [desc(table.recordedAt)],
        limit: 3,
      },
      queryLogs: {
        columns: {
          fingerprint: true,
          durationMs: true,
          status: true,
          recommendation: true,
        },
        orderBy: (table, { desc }) => [desc(table.occurredAt)],
        limit: 3,
      },
    },
  });

  console.log(`Seeded ${result.user.id} (${DEMO_EMAIL})`);
  console.log(`  metrics inserted:     ${result.metricCount}`);
  console.log(`  query logs inserted:  ${result.queryCount}`);
  console.log(`  relational readback:  ${seededUser ? "ok" : "missing"}`);
  if (seededUser) {
    console.log(
      `  latest p99 samples:   ${seededUser.metrics
        .map((metric) => `${metric.p99LatencyMs}ms`)
        .join(", ")}`,
    );
  }
}

try {
  await seed();
} catch (error: unknown) {
  console.error("Seed failed:", error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
