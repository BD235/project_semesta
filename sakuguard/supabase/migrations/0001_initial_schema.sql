-- ====================================================================
-- SAKUGUARD DATABASE INITIAL SCHEMA (V3)
-- ====================================================================

-- 1. Ekstensi
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- 2. Fungsi Helper Updated At
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Tabel Profiles
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
    currency TEXT NOT NULL DEFAULT 'IDR',
    cycle_type TEXT NOT NULL DEFAULT 'monthly' CHECK (cycle_type IN ('monthly', 'weekly', 'custom')),
    income_day SMALLINT CHECK (income_day BETWEEN 1 AND 31),
    onboarding_completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_profiles_user_id UNIQUE (user_id),
    CONSTRAINT uq_profiles_id_user UNIQUE (id, user_id)
);

-- 4. Tabel Wallets
CREATE TABLE public.wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('cash', 'bank', 'ewallet', 'other')),
    include_in_spendable BOOLEAN NOT NULL DEFAULT true,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_wallets_id_user UNIQUE (id, user_id)
);

-- 5. Tabel Categories
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
    parent_id UUID,
    is_essential BOOLEAN NOT NULL DEFAULT false,
    icon_key TEXT NOT NULL DEFAULT 'folder',
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_categories_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id, user_id) REFERENCES public.categories(id, user_id),
    CONSTRAINT chk_categories_no_self_parent CHECK (parent_id != id)
);

-- 6. Tabel Financial Periods (dengan Exclusion Constraint btree_gist)
CREATE TABLE public.financial_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    timezone_snapshot TEXT NOT NULL DEFAULT 'Asia/Jakarta',
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_financial_periods_id_user UNIQUE (id, user_id),
    CONSTRAINT chk_financial_periods_dates CHECK (end_date > start_date),
    CONSTRAINT exclude_overlapping_financial_periods EXCLUDE USING gist (
        user_id WITH =,
        daterange(start_date, end_date, '[)') WITH &&
    ) WHERE (deleted_at IS NULL)
);

-- 7. Tabel Budgets
CREATE TABLE public.budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    period_id UUID NOT NULL,
    category_id UUID NOT NULL,
    rollover_policy TEXT NOT NULL DEFAULT 'none' CHECK (rollover_policy IN ('none', 'positive_only', 'signed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_budgets_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_budgets_period FOREIGN KEY (period_id, user_id) REFERENCES public.financial_periods(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_budgets_category FOREIGN KEY (category_id, user_id) REFERENCES public.categories(id, user_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_budgets_user_period_category
    ON public.budgets (user_id, period_id, category_id)
    WHERE (deleted_at IS NULL);

-- 8. Tabel Budget Allocations
CREATE TABLE public.budget_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    budget_id UUID NOT NULL,
    amount BIGINT NOT NULL CHECK (amount != 0),
    reason TEXT NOT NULL CHECK (reason IN ('initial', 'increase', 'decrease', 'transfer', 'rollover')),
    operation_id UUID NOT NULL,
    source_budget_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_budget_allocations_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_budget_allocations_budget FOREIGN KEY (budget_id, user_id) REFERENCES public.budgets(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_budget_allocations_source FOREIGN KEY (source_budget_id, user_id) REFERENCES public.budgets(id, user_id)
);

-- 9. Tabel Recurring Rules
CREATE TABLE public.recurring_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
    amount BIGINT NOT NULL CHECK (amount > 0),
    wallet_id UUID NOT NULL,
    category_id UUID NOT NULL,
    frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
    interval_count INT NOT NULL DEFAULT 1 CHECK (interval_count > 0),
    anchor_date DATE NOT NULL,
    timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
    next_due_date DATE NOT NULL,
    end_date DATE,
    mode TEXT NOT NULL DEFAULT 'remind_only' CHECK (mode IN ('remind_only', 'auto_post')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_recurring_rules_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_recurring_rules_wallet FOREIGN KEY (wallet_id, user_id) REFERENCES public.wallets(id, user_id),
    CONSTRAINT fk_recurring_rules_category FOREIGN KEY (category_id, user_id) REFERENCES public.categories(id, user_id)
);

-- 10. Tabel Recurring Occurrences
CREATE TABLE public.recurring_occurrences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    rule_id UUID NOT NULL,
    due_date DATE NOT NULL,
    expected_amount BIGINT NOT NULL CHECK (expected_amount > 0),
    status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'posted', 'skipped')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_recurring_occurrences_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_recurring_occurrences_rule FOREIGN KEY (rule_id, user_id) REFERENCES public.recurring_rules(id, user_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_recurring_occurrences_rule_date
    ON public.recurring_occurrences (user_id, rule_id, due_date)
    WHERE (deleted_at IS NULL);

-- 11. Tabel Transactions (Header)
CREATE TABLE public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL,
    note TEXT,
    source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'import', 'recurring', 'receipt', 'voice')),
    reverses_transaction_id UUID,
    recurring_occurrence_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_transactions_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_transactions_reverse FOREIGN KEY (reverses_transaction_id, user_id) REFERENCES public.transactions(id, user_id),
    CONSTRAINT fk_transactions_occurrence FOREIGN KEY (recurring_occurrence_id, user_id) REFERENCES public.recurring_occurrences(id, user_id)
);

-- 12. Tabel Debts
CREATE TABLE public.debts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    direction TEXT NOT NULL CHECK (direction IN ('i_owe', 'owed_to_me')),
    counterparty_name TEXT NOT NULL,
    principal_amount BIGINT NOT NULL CHECK (principal_amount > 0),
    opened_on DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE,
    opening_transaction_id UUID,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_debts_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_debts_opening_tx FOREIGN KEY (opening_transaction_id, user_id) REFERENCES public.transactions(id, user_id)
);

-- 13. Tabel Debt Payments
CREATE TABLE public.debt_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    debt_id UUID NOT NULL,
    transaction_id UUID NOT NULL,
    principal_amount BIGINT NOT NULL CHECK (principal_amount > 0),
    interest_amount BIGINT NOT NULL DEFAULT 0 CHECK (interest_amount >= 0),
    paid_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_debt_payments_id_user UNIQUE (id, user_id),
    CONSTRAINT uq_debt_payments_tx UNIQUE (user_id, transaction_id),
    CONSTRAINT fk_debt_payments_debt FOREIGN KEY (debt_id, user_id) REFERENCES public.debts(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_debt_payments_tx FOREIGN KEY (transaction_id, user_id) REFERENCES public.transactions(id, user_id) ON DELETE CASCADE
);

-- 14. Tabel Split Groups
CREATE TABLE public.split_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_split_groups_id_user UNIQUE (id, user_id)
);

-- 15. Tabel Split Members
CREATE TABLE public.split_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    group_id UUID NOT NULL,
    display_name TEXT NOT NULL,
    is_self BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_split_members_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_split_members_group FOREIGN KEY (group_id, user_id) REFERENCES public.split_groups(id, user_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_split_members_self_per_group
    ON public.split_members (user_id, group_id, is_self)
    WHERE (is_self = true AND deleted_at IS NULL);

-- 16. Tabel Split Expenses
CREATE TABLE public.split_expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    group_id UUID NOT NULL,
    title TEXT NOT NULL,
    total_amount BIGINT NOT NULL CHECK (total_amount > 0),
    occurred_at TIMESTAMPTZ NOT NULL,
    split_method TEXT NOT NULL CHECK (split_method IN ('equal', 'percentage', 'weight', 'custom')),
    category_id UUID,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'finalized')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_split_expenses_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_split_expenses_group FOREIGN KEY (group_id, user_id) REFERENCES public.split_groups(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_split_expenses_category FOREIGN KEY (category_id, user_id) REFERENCES public.categories(id, user_id)
);

-- 17. Tabel Split Payments
CREATE TABLE public.split_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    split_expense_id UUID NOT NULL,
    member_id UUID NOT NULL,
    amount BIGINT NOT NULL CHECK (amount > 0),
    transaction_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_split_payments_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_split_payments_expense FOREIGN KEY (split_expense_id, user_id) REFERENCES public.split_expenses(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_split_payments_member FOREIGN KEY (member_id, user_id) REFERENCES public.split_members(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_split_payments_tx FOREIGN KEY (transaction_id, user_id) REFERENCES public.transactions(id, user_id)
);

-- 18. Tabel Split Shares
CREATE TABLE public.split_shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    split_expense_id UUID NOT NULL,
    member_id UUID NOT NULL,
    weight NUMERIC(18,6),
    basis_points INT,
    amount_due BIGINT NOT NULL DEFAULT 0 CHECK (amount_due >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_split_shares_id_user UNIQUE (id, user_id),
    CONSTRAINT uq_split_shares_expense_member UNIQUE (user_id, split_expense_id, member_id),
    CONSTRAINT fk_split_shares_expense FOREIGN KEY (split_expense_id, user_id) REFERENCES public.split_expenses(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_split_shares_member FOREIGN KEY (member_id, user_id) REFERENCES public.split_members(id, user_id) ON DELETE CASCADE
);

-- 19. Tabel Split Settlements
CREATE TABLE public.split_settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    group_id UUID NOT NULL,
    from_member_id UUID NOT NULL,
    to_member_id UUID NOT NULL,
    amount BIGINT NOT NULL CHECK (amount > 0),
    paid_at TIMESTAMPTZ NOT NULL,
    transaction_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_split_settlements_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_split_settlements_group FOREIGN KEY (group_id, user_id) REFERENCES public.split_groups(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_split_settlements_from FOREIGN KEY (from_member_id, user_id) REFERENCES public.split_members(id, user_id),
    CONSTRAINT fk_split_settlements_to FOREIGN KEY (to_member_id, user_id) REFERENCES public.split_members(id, user_id),
    CONSTRAINT fk_split_settlements_tx FOREIGN KEY (transaction_id, user_id) REFERENCES public.transactions(id, user_id),
    CONSTRAINT chk_split_settlements_different_members CHECK (from_member_id != to_member_id)
);

-- 20. Tabel Goals
CREATE TABLE public.goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    target_amount BIGINT NOT NULL CHECK (target_amount > 0),
    deadline DATE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_goals_id_user UNIQUE (id, user_id)
);

-- 21. Tabel Goal Contributions
CREATE TABLE public.goal_contributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    goal_id UUID NOT NULL,
    wallet_id UUID NOT NULL,
    amount BIGINT NOT NULL CHECK (amount != 0),
    contributed_at TIMESTAMPTZ NOT NULL,
    transaction_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_goal_contributions_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_goal_contributions_goal FOREIGN KEY (goal_id, user_id) REFERENCES public.goals(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_goal_contributions_wallet FOREIGN KEY (wallet_id, user_id) REFERENCES public.wallets(id, user_id),
    CONSTRAINT fk_goal_contributions_tx FOREIGN KEY (transaction_id, user_id) REFERENCES public.transactions(id, user_id)
);

-- 22. Tabel Transaction Entries (Ledger Detail)
CREATE TABLE public.transaction_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    transaction_id UUID NOT NULL,
    wallet_id UUID,
    amount BIGINT NOT NULL,
    report_kind TEXT NOT NULL DEFAULT 'none' CHECK (report_kind IN ('income', 'expense', 'none')),
    report_amount BIGINT NOT NULL DEFAULT 0,
    category_id UUID,
    debt_id UUID,
    goal_id UUID,
    split_expense_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_transaction_entries_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_transaction_entries_tx FOREIGN KEY (transaction_id, user_id) REFERENCES public.transactions(id, user_id) ON DELETE CASCADE,
    CONSTRAINT fk_transaction_entries_wallet FOREIGN KEY (wallet_id, user_id) REFERENCES public.wallets(id, user_id),
    CONSTRAINT fk_transaction_entries_category FOREIGN KEY (category_id, user_id) REFERENCES public.categories(id, user_id),
    CONSTRAINT fk_transaction_entries_debt FOREIGN KEY (debt_id, user_id) REFERENCES public.debts(id, user_id),
    CONSTRAINT fk_transaction_entries_goal FOREIGN KEY (goal_id, user_id) REFERENCES public.goals(id, user_id),
    CONSTRAINT fk_transaction_entries_split FOREIGN KEY (split_expense_id, user_id) REFERENCES public.split_expenses(id, user_id),
    CONSTRAINT chk_entries_wallet_amount CHECK (wallet_id IS NOT NULL OR amount = 0),
    CONSTRAINT chk_entries_report_kind CHECK (
        (report_kind = 'none' AND report_amount = 0 AND category_id IS NULL) OR
        (report_kind IN ('income', 'expense') AND category_id IS NOT NULL)
    )
);

-- 23. Tabel Receipt Attachments
CREATE TABLE public.receipt_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    transaction_id UUID NOT NULL,
    storage_path TEXT NOT NULL,
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
    size_bytes BIGINT NOT NULL CHECK (size_bytes BETWEEN 1 AND 5242880),
    upload_status TEXT NOT NULL DEFAULT 'pending' CHECK (upload_status IN ('pending', 'ready', 'failed')),
    extracted_data JSONB,
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_receipt_attachments_id_user UNIQUE (id, user_id),
    CONSTRAINT fk_receipt_attachments_tx FOREIGN KEY (transaction_id, user_id) REFERENCES public.transactions(id, user_id) ON DELETE CASCADE
);

-- 24. Tabel Metadata Notifikasi & Perangkat (docs/02_Database.md & docs/10_Database.dbml)
CREATE TABLE public.notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    budget_enabled BOOLEAN NOT NULL DEFAULT true,
    bill_enabled BOOLEAN NOT NULL DEFAULT true,
    debt_enabled BOOLEAN NOT NULL DEFAULT true,
    weekly_enabled BOOLEAN NOT NULL DEFAULT true,
    hide_amounts BOOLEAN NOT NULL DEFAULT true,
    quiet_start TIME,
    quiet_end TIME,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_notification_preferences_user UNIQUE (user_id),
    CONSTRAINT uq_notification_preferences_id_user UNIQUE (id, user_id)
);

CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('budget', 'bill', 'debt', 'weekly', 'emergency')),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    dedup_key TEXT NOT NULL,
    entity_id UUID,
    scheduled_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_notifications_id_user UNIQUE (id, user_id),
    CONSTRAINT uq_notifications_user_dedup UNIQUE (user_id, dedup_key)
);

CREATE TABLE public.devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL CHECK (platform IN ('android', 'web')),
    push_token TEXT,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    version BIGINT NOT NULL DEFAULT 1,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_devices_id_user UNIQUE (id, user_id)
);

-- 25. Tabel Sync Infrastructure & Idempotency
CREATE TABLE public.mutation_receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    operation_id UUID NOT NULL,
    request_hash TEXT NOT NULL,
    result JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_mutation_receipts_user_operation UNIQUE (user_id, operation_id)
);

CREATE TABLE public.sync_state (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    last_revision BIGINT NOT NULL DEFAULT 0,
    min_available_revision BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_sync_state_user UNIQUE (user_id)
);

CREATE TABLE public.change_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    revision BIGINT NOT NULL,
    operation_id UUID NOT NULL,
    changes JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_change_batches_user_revision UNIQUE (user_id, revision)
);

-- 26. Penutupan Akses Raw Write pada Ledger (docs/06_Keamanan.md)
REVOKE INSERT, UPDATE, DELETE ON
    public.transactions,
    public.transaction_entries,
    public.wallets,
    public.budgets,
    public.budget_allocations,
    public.mutation_receipts,
    public.sync_state,
    public.change_batches
FROM anon, authenticated;

-- 27. Pengaturan Row Level Security (RLS)
DO $$
DECLARE
    tbl text;
BEGIN
    FOR tbl IN 
        SELECT tablename FROM pg_tables WHERE schemaname = 'public'
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'p_read_own_' || tbl, tbl);
        EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (auth.uid() = user_id);', 'p_read_own_' || tbl, tbl);
    END LOOP;
END;
$$;
