# PulseAI Architecture Spec

Revision 2.4 · Last audit 2026-10-18 · Apache 2.0

PulseAI is a deterministic query optimization engine for PostgreSQL. It observes
the wire protocol from a read-only sidecar lane, reconstructs query shapes, and
emits reviewable index migrations. It does not proxy, rewrite, or block
application traffic.

## 1. Observation boundary

- PostgreSQL protocol v3 frames are sampled passively from a socket connected to
  a read replica.
- The sidecar runs as a non-root, distroless container with a read-only root
  filesystem and no external network egress.
- Query parsing happens in-process. Raw literals are discarded after the
  fingerprint is computed.
- The application does not import an SDK and does not change its connection
  string.

## 2. Query fingerprints

A fingerprint is a SHA-256 digest of the normalized statement and its parameter
type signature. The normalization pass:

1. Replaces literal values with typed placeholders.
2. Collapses insignificant whitespace.
3. Sorts deterministic predicate terms.
4. Retains the plan shape hash and buffer counters.

Only fingerprints, plan shapes, and numeric telemetry are eligible for storage.
A deployment can disable persistent storage entirely with `mode: "ephemeral"`.

## 3. Optimization pipeline

### Observe

Collect statement fingerprints, execution counts, p50/p99 latency, buffer
statistics, and lock waits over a configurable replay window. The default window
is 12 hours.

### Infer

Generate index candidates and alternate join orders. Each candidate is replayed
against sampled cardinalities in an isolated Postgres instance. A candidate is
eligible only when it is supported by at least 30 deterministic runs and its
confidence interval excludes the baseline p99.

### Apply

Render the winning candidate as a Drizzle schema diff and a PostgreSQL migration:

```sql
CREATE INDEX CONCURRENTLY IF NOT EXISTS
  query_logs_status_occurred_user_idx
  ON query_logs (status, occurred_at DESC, user_id);
```

The generated migration always includes:

- `CONCURRENTLY` for production-safe index creation.
- `IF NOT EXISTS` for idempotency.
- A rollback predicate tied to the measured regression budget.
- A checksum of the sampled workload used during inference.

## 4. Safety budgets

```ts
export interface SafetyBudget {
  readonly maxLockWaitMs: number;
  readonly requireConcurrentIndexes: boolean;
  readonly rollbackBelowP99Gain: number;
  readonly maxIndexWriteAmplification: number;
}
```

Defaults:

| Constraint                 | Default | Behavior on breach |
| -------------------------- | ------- | ------------------ |
| `maxLockWaitMs`            | 50      | Fail closed        |
| `requireConcurrentIndexes` | true    | Reject migration   |
| `rollbackBelowP99Gain`     | 0.15    | Abort apply        |
| `maxIndexWriteAmplification` | 1.12  | Reject migration   |

Fail-closed means the CI process exits non-zero. PulseAI does not auto-merge a
migration.

## 5. Telemetry retention

| Plan        | Fingerprints | Plan shapes | Decision logs | Raw query text |
| ----------- | ------------ | ----------- | ------------- | -------------- |
| Developer   | 7 days       | 7 days      | 7 days        | Never          |
| Startup     | 90 days      | 90 days     | 1 year        | Never          |
| Enterprise  | Custom       | Custom      | Custom        | Never by default |

## 6. Failure modes

- **Replica unavailable:** observation pauses; existing plans remain valid.
- **Sidecar crash:** the PostgreSQL connection is unaffected; the container
  restarts under its supervisor.
- **Inference timeout:** no migration is emitted; CI remains green unless
  `mode: "strict"` is set.
- **Regression detected:** the rollback predicate drops the new index
  concurrently and records the decision log entry.

## 7. Reproducing the benchmark

The public benchmark harness uses PostgreSQL 16.4 on a 96-vCPU / 384 GB
instance, a warm shared buffer cache, and a TPC-H-derived workload. The reported
84% figure is the median p99 reduction across 30 runs and three workload classes.
Raw JSON, run identifiers, and the harness commit are published in the
repository.

## 8. License

The optimization engine and benchmark harness are licensed under Apache 2.0.
The PulseAI name, logo, and managed service control plane are not covered by
that license.
