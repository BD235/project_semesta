-- ====================================================================
-- SAKUGUARD DATABASE CORE RPC FUNCTIONS & MASTER RLS POLICIES (V3)
-- ====================================================================

-- 1. Helper Sync Lock & Increment
CREATE OR REPLACE FUNCTION public._lock_and_bump_sync(p_user_id UUID, p_operation_id UUID, p_changes JSONB)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_rev BIGINT;
BEGIN
    INSERT INTO public.sync_state (user_id, last_revision, min_available_revision)
    VALUES (p_user_id, 1, 0)
    ON CONFLICT (user_id) DO UPDATE
    SET last_revision = public.sync_state.last_revision + 1,
        updated_at = timezone('utc'::text, now())
    RETURNING last_revision INTO v_rev;

    INSERT INTO public.change_batches (user_id, revision, operation_id, changes)
    VALUES (p_user_id, v_rev, p_operation_id, p_changes);

    RETURN v_rev;
END;
$$;

-- 2. RPC: post_transaction
CREATE OR REPLACE FUNCTION public.post_transaction(
    p_operation_id UUID,
    p_base_version BIGINT,
    p_wallet_id UUID,
    p_category_id UUID,
    p_amount BIGINT,
    p_report_kind TEXT,
    p_occurred_at TIMESTAMPTZ,
    p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_tx_id UUID;
    v_entry_id UUID;
    v_receipt JSONB;
    v_cash_delta BIGINT;
    v_report_delta BIGINT;
    v_new_rev BIGINT;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesi autentikasi tidak valid';
    END IF;

    -- Idempotency check
    SELECT result INTO v_receipt FROM public.mutation_receipts 
    WHERE user_id = v_user_id AND operation_id = p_operation_id;
    IF FOUND THEN
        RETURN v_receipt;
    END IF;

    -- Validasi nominal
    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Nominal transaksi harus lebih besar dari 0';
    END IF;

    IF p_report_kind = 'expense' THEN
        v_cash_delta := -p_amount;
        v_report_delta := p_amount;
    ELSIF p_report_kind = 'income' THEN
        v_cash_delta := p_amount;
        v_report_delta := p_amount;
    ELSE
        RAISE EXCEPTION 'report_kind harus berupa expense atau income';
    END IF;

    -- Verifikasi kepemilikan wallet & category
    IF NOT EXISTS (SELECT 1 FROM public.wallets WHERE id = p_wallet_id AND user_id = v_user_id AND deleted_at IS NULL) THEN
        RAISE EXCEPTION 'Dompet tidak ditemukan atau bukan milik Anda';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.categories WHERE id = p_category_id AND user_id = v_user_id AND deleted_at IS NULL) THEN
        RAISE EXCEPTION 'Kategori tidak ditemukan atau bukan milik Anda';
    END IF;

    -- Insert Header
    v_tx_id := gen_random_uuid();
    INSERT INTO public.transactions (
        id, user_id, kind, occurred_at, note, source, version
    ) VALUES (
        v_tx_id, v_user_id, p_report_kind, p_occurred_at, p_note, 'manual', 1
    );

    -- Insert Entry
    v_entry_id := gen_random_uuid();
    INSERT INTO public.transaction_entries (
        id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, category_id, version
    ) VALUES (
        v_entry_id, v_user_id, v_tx_id, p_wallet_id, v_cash_delta, p_report_kind, v_report_delta, p_category_id, 1
    );

    -- Bump sync revision
    v_new_rev := public._lock_and_bump_sync(v_user_id, p_operation_id, jsonb_build_object(
        'upserted_transactions', jsonb_build_array(v_tx_id),
        'upserted_entries', jsonb_build_array(v_entry_id)
    ));

    -- Buat Receipt
    v_receipt := jsonb_build_object(
        'status', 'success',
        'operation_id', p_operation_id,
        'revision', v_new_rev,
        'transaction_id', v_tx_id
    );

    INSERT INTO public.mutation_receipts (user_id, operation_id, request_hash, result)
    VALUES (v_user_id, p_operation_id, 'hash_canonical', v_receipt);

    RETURN v_receipt;
END;
$$;

-- 3. RPC: transfer_wallet
CREATE OR REPLACE FUNCTION public.transfer_wallet(
    p_operation_id UUID,
    p_source_wallet_id UUID,
    p_dest_wallet_id UUID,
    p_amount BIGINT,
    p_fee BIGINT DEFAULT 0,
    p_fee_category_id UUID DEFAULT NULL,
    p_occurred_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_tx_id UUID;
    v_receipt JSONB;
    v_new_rev BIGINT;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesi autentikasi tidak valid';
    END IF;

    SELECT result INTO v_receipt FROM public.mutation_receipts 
    WHERE user_id = v_user_id AND operation_id = p_operation_id;
    IF FOUND THEN
        RETURN v_receipt;
    END IF;

    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Nominal transfer harus positif';
    END IF;

    IF p_source_wallet_id = p_dest_wallet_id THEN
        RAISE EXCEPTION 'Dompet tujuan tidak boleh sama dengan dompet asal';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.wallets WHERE id = p_source_wallet_id AND user_id = v_user_id AND deleted_at IS NULL) THEN
        RAISE EXCEPTION 'Dompet asal tidak ditemukan';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.wallets WHERE id = p_dest_wallet_id AND user_id = v_user_id AND deleted_at IS NULL) THEN
        RAISE EXCEPTION 'Dompet tujuan tidak ditemukan';
    END IF;

    v_tx_id := gen_random_uuid();
    INSERT INTO public.transactions (
        id, user_id, kind, occurred_at, note, source, version
    ) VALUES (
        v_tx_id, v_user_id, 'transfer', p_occurred_at, p_note, 'manual', 1
    );

    -- Entry 1: Dompet Asal Keluar
    INSERT INTO public.transaction_entries (
        id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, version
    ) VALUES (
        gen_random_uuid(), v_user_id, v_tx_id, p_source_wallet_id, -p_amount, 'none', 0, 1
    );

    -- Entry 2: Dompet Tujuan Masuk
    INSERT INTO public.transaction_entries (
        id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, version
    ) VALUES (
        gen_random_uuid(), v_user_id, v_tx_id, p_dest_wallet_id, p_amount, 'none', 0, 1
    );

    -- Entry 3: Biaya Admin (Jika Ada)
    IF p_fee > 0 THEN
        IF p_fee_category_id IS NULL THEN
            RAISE EXCEPTION 'Kategori biaya admin wajib diisi jika ada fee';
        END IF;
        INSERT INTO public.transaction_entries (
            id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, category_id, version
        ) VALUES (
            gen_random_uuid(), v_user_id, v_tx_id, p_source_wallet_id, -p_fee, 'expense', p_fee, p_fee_category_id, 1
        );
    END IF;

    v_new_rev := public._lock_and_bump_sync(v_user_id, p_operation_id, jsonb_build_object(
        'upserted_transactions', jsonb_build_array(v_tx_id)
    ));

    v_receipt := jsonb_build_object(
        'status', 'success',
        'operation_id', p_operation_id,
        'revision', v_new_rev,
        'transaction_id', v_tx_id
    );

    INSERT INTO public.mutation_receipts (user_id, operation_id, request_hash, result)
    VALUES (v_user_id, p_operation_id, 'hash_canonical', v_receipt);

    RETURN v_receipt;
END;
$$;

-- 4. RPC: void_transaction
CREATE OR REPLACE FUNCTION public.void_transaction(
    p_operation_id UUID,
    p_transaction_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_receipt JSONB;
    v_new_rev BIGINT;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesi autentikasi tidak valid';
    END IF;

    SELECT result INTO v_receipt FROM public.mutation_receipts 
    WHERE user_id = v_user_id AND operation_id = p_operation_id;
    IF FOUND THEN
        RETURN v_receipt;
    END IF;

    -- Tombstone Transaction Header
    UPDATE public.transactions 
    SET deleted_at = v_now, version = version + 1
    WHERE id = p_transaction_id AND user_id = v_user_id AND deleted_at IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Transaksi tidak ditemukan atau sudah dibatalkan';
    END IF;

    -- Cascading Tombstone ke entries
    UPDATE public.transaction_entries 
    SET deleted_at = v_now, version = version + 1
    WHERE transaction_id = p_transaction_id AND user_id = v_user_id;

    -- Tombstone debt_payments jika ada
    UPDATE public.debt_payments
    SET deleted_at = v_now, version = version + 1
    WHERE transaction_id = p_transaction_id AND user_id = v_user_id;

    -- Tombstone split_payments jika ada
    UPDATE public.split_payments
    SET deleted_at = v_now, version = version + 1
    WHERE transaction_id = p_transaction_id AND user_id = v_user_id;

    v_new_rev := public._lock_and_bump_sync(v_user_id, p_operation_id, jsonb_build_object(
        'tombstoned_transactions', jsonb_build_array(p_transaction_id)
    ));

    v_receipt := jsonb_build_object(
        'status', 'success',
        'operation_id', p_operation_id,
        'revision', v_new_rev,
        'voided_transaction_id', p_transaction_id
    );

    INSERT INTO public.mutation_receipts (user_id, operation_id, request_hash, result)
    VALUES (v_user_id, p_operation_id, 'hash_canonical', v_receipt);

    RETURN v_receipt;
END;
$$;

-- 5. RPC: create_wallet_with_opening_balance
CREATE OR REPLACE FUNCTION public.create_wallet_with_opening_balance(
    p_operation_id UUID,
    p_name TEXT,
    p_kind TEXT,
    p_include_in_spendable BOOLEAN DEFAULT true,
    p_initial_balance BIGINT DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_wallet_id UUID;
    v_tx_id UUID;
    v_receipt JSONB;
    v_new_rev BIGINT;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesi autentikasi tidak valid';
    END IF;

    SELECT result INTO v_receipt FROM public.mutation_receipts 
    WHERE user_id = v_user_id AND operation_id = p_operation_id;
    IF FOUND THEN
        RETURN v_receipt;
    END IF;

    IF p_initial_balance < 0 THEN
        RAISE EXCEPTION 'Saldo awal tidak boleh negatif';
    END IF;

    v_wallet_id := gen_random_uuid();
    INSERT INTO public.wallets (
        id, user_id, name, kind, include_in_spendable, version
    ) VALUES (
        v_wallet_id, v_user_id, p_name, p_kind, p_include_in_spendable, 1
    );

    IF p_initial_balance > 0 THEN
        v_tx_id := gen_random_uuid();
        INSERT INTO public.transactions (
            id, user_id, kind, occurred_at, note, source, version
        ) VALUES (
            v_tx_id, v_user_id, 'opening_balance', timezone('utc'::text, now()), 'Saldo Awal ' || p_name, 'manual', 1
        );

        INSERT INTO public.transaction_entries (
            id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, version
        ) VALUES (
            gen_random_uuid(), v_user_id, v_tx_id, v_wallet_id, p_initial_balance, 'none', 0, 1
        );
    END IF;

    v_new_rev := public._lock_and_bump_sync(v_user_id, p_operation_id, jsonb_build_object(
        'upserted_wallets', jsonb_build_array(v_wallet_id)
    ));

    v_receipt := jsonb_build_object(
        'status', 'success',
        'operation_id', p_operation_id,
        'revision', v_new_rev,
        'wallet_id', v_wallet_id,
        'transaction_id', v_tx_id
    );

    INSERT INTO public.mutation_receipts (user_id, operation_id, request_hash, result)
    VALUES (v_user_id, p_operation_id, 'hash_canonical', v_receipt);

    RETURN v_receipt;
END;
$$;

-- 6. RPC: allocate_budget
CREATE OR REPLACE FUNCTION public.allocate_budget(
    p_operation_id UUID,
    p_period_id UUID,
    p_category_id UUID,
    p_amount BIGINT,
    p_reason TEXT DEFAULT 'initial'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_budget_id UUID;
    v_alloc_id UUID;
    v_receipt JSONB;
    v_new_rev BIGINT;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesi autentikasi tidak valid';
    END IF;

    SELECT result INTO v_receipt FROM public.mutation_receipts 
    WHERE user_id = v_user_id AND operation_id = p_operation_id;
    IF FOUND THEN
        RETURN v_receipt;
    END IF;

    IF p_amount = 0 THEN
        RAISE EXCEPTION 'Nominal alokasi budget tidak boleh 0';
    END IF;

    SELECT id INTO v_budget_id
    FROM public.budgets
    WHERE user_id = v_user_id AND period_id = p_period_id AND category_id = p_category_id AND deleted_at IS NULL
    LIMIT 1;

    IF v_budget_id IS NULL THEN
        v_budget_id := gen_random_uuid();
        INSERT INTO public.budgets (
            id, user_id, period_id, category_id, rollover_policy, version
        ) VALUES (
            v_budget_id, v_user_id, p_period_id, p_category_id, 'none', 1
        );
    END IF;

    v_alloc_id := gen_random_uuid();
    INSERT INTO public.budget_allocations (
        id, user_id, budget_id, amount, reason, operation_id, version
    ) VALUES (
        v_alloc_id, v_user_id, v_budget_id, p_amount, p_reason, p_operation_id, 1
    );

    v_new_rev := public._lock_and_bump_sync(v_user_id, p_operation_id, jsonb_build_object(
        'upserted_budgets', jsonb_build_array(v_budget_id),
        'upserted_allocations', jsonb_build_array(v_alloc_id)
    ));

    v_receipt := jsonb_build_object(
        'status', 'success',
        'operation_id', p_operation_id,
        'revision', v_new_rev,
        'budget_id', v_budget_id,
        'allocation_id', v_alloc_id
    );

    INSERT INTO public.mutation_receipts (user_id, operation_id, request_hash, result)
    VALUES (v_user_id, p_operation_id, 'hash_canonical', v_receipt);

    RETURN v_receipt;
END;
$$;

-- 7. RPC: record_debt_payment
CREATE OR REPLACE FUNCTION public.record_debt_payment(
    p_operation_id UUID,
    p_debt_id UUID,
    p_wallet_id UUID,
    p_principal_amount BIGINT,
    p_interest_amount BIGINT DEFAULT 0,
    p_interest_category_id UUID DEFAULT NULL,
    p_paid_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_direction TEXT;
    v_counterparty TEXT;
    v_tx_id UUID;
    v_payment_id UUID;
    v_cash_delta BIGINT;
    v_receipt JSONB;
    v_new_rev BIGINT;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesi autentikasi tidak valid';
    END IF;

    SELECT result INTO v_receipt FROM public.mutation_receipts 
    WHERE user_id = v_user_id AND operation_id = p_operation_id;
    IF FOUND THEN
        RETURN v_receipt;
    END IF;

    IF p_principal_amount <= 0 OR p_interest_amount < 0 THEN
        RAISE EXCEPTION 'Nominal pembayaran pokok harus > 0 dan bunga >= 0';
    END IF;

    SELECT direction, counterparty_name INTO v_direction, v_counterparty
    FROM public.debts
    WHERE id = p_debt_id AND user_id = v_user_id AND deleted_at IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Catatan utang/piutang tidak ditemukan';
    END IF;

    IF v_direction = 'i_owe' THEN
        v_cash_delta := -p_principal_amount;
    ELSE
        v_cash_delta := p_principal_amount;
    END IF;

    v_tx_id := gen_random_uuid();
    INSERT INTO public.transactions (
        id, user_id, kind, occurred_at, note, source, version
    ) VALUES (
        v_tx_id, v_user_id, 'repayment', p_paid_at, COALESCE(p_note, 'Cicilan / Pelunasan ' || v_counterparty), 'manual', 1
    );

    -- Entry Pokok (Non-Beban Laporan)
    INSERT INTO public.transaction_entries (
        id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, debt_id, version
    ) VALUES (
        gen_random_uuid(), v_user_id, v_tx_id, p_wallet_id, v_cash_delta, 'none', 0, p_debt_id, 1
    );

    -- Entry Bunga (Jika Ada)
    IF p_interest_amount > 0 THEN
        IF p_interest_category_id IS NULL THEN
            RAISE EXCEPTION 'Kategori wajib dipilih jika terdapat bunga/biaya tambahan';
        END IF;
        INSERT INTO public.transaction_entries (
            id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, category_id, debt_id, version
        ) VALUES (
            gen_random_uuid(),
            v_user_id,
            v_tx_id,
            p_wallet_id,
            CASE WHEN v_direction = 'i_owe' THEN -p_interest_amount ELSE p_interest_amount END,
            CASE WHEN v_direction = 'i_owe' THEN 'expense' ELSE 'income' END,
            p_interest_amount,
            p_interest_category_id,
            p_debt_id,
            1
        );
    END IF;

    v_payment_id := gen_random_uuid();
    INSERT INTO public.debt_payments (
        id, user_id, debt_id, transaction_id, principal_amount, interest_amount, paid_at, version
    ) VALUES (
        v_payment_id, v_user_id, p_debt_id, v_tx_id, p_principal_amount, p_interest_amount, p_paid_at, 1
    );

    v_new_rev := public._lock_and_bump_sync(v_user_id, p_operation_id, jsonb_build_object(
        'upserted_transactions', jsonb_build_array(v_tx_id),
        'upserted_debt_payments', jsonb_build_array(v_payment_id)
    ));

    v_receipt := jsonb_build_object(
        'status', 'success',
        'operation_id', p_operation_id,
        'revision', v_new_rev,
        'debt_payment_id', v_payment_id,
        'transaction_id', v_tx_id
    );

    INSERT INTO public.mutation_receipts (user_id, operation_id, request_hash, result)
    VALUES (v_user_id, p_operation_id, 'hash_canonical', v_receipt);

    RETURN v_receipt;
END;
$$;

-- 8. RPC: record_goal_contribution
CREATE OR REPLACE FUNCTION public.record_goal_contribution(
    p_operation_id UUID,
    p_goal_id UUID,
    p_wallet_id UUID,
    p_amount BIGINT,
    p_contributed_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_contrib_id UUID;
    v_receipt JSONB;
    v_new_rev BIGINT;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesi autentikasi tidak valid';
    END IF;

    SELECT result INTO v_receipt FROM public.mutation_receipts 
    WHERE user_id = v_user_id AND operation_id = p_operation_id;
    IF FOUND THEN
        RETURN v_receipt;
    END IF;

    IF p_amount = 0 THEN
        RAISE EXCEPTION 'Nominal kontribusi goal tidak boleh 0';
    END IF;

    v_contrib_id := gen_random_uuid();
    INSERT INTO public.goal_contributions (
        id, user_id, goal_id, wallet_id, amount, contributed_at, version
    ) VALUES (
        v_contrib_id, v_user_id, p_goal_id, p_wallet_id, p_amount, p_contributed_at, 1
    );

    v_new_rev := public._lock_and_bump_sync(v_user_id, p_operation_id, jsonb_build_object(
        'upserted_goal_contributions', jsonb_build_array(v_contrib_id)
    ));

    v_receipt := jsonb_build_object(
        'status', 'success',
        'operation_id', p_operation_id,
        'revision', v_new_rev,
        'goal_contribution_id', v_contrib_id
    );

    INSERT INTO public.mutation_receipts (user_id, operation_id, request_hash, result)
    VALUES (v_user_id, p_operation_id, 'hash_canonical', v_receipt);

    RETURN v_receipt;
END;
$$;

-- 9. RPC: record_split_expense
CREATE OR REPLACE FUNCTION public.record_split_expense(
    p_operation_id UUID,
    p_group_id UUID,
    p_title TEXT,
    p_total_amount BIGINT,
    p_split_method TEXT,
    p_category_id UUID,
    p_wallet_id UUID,
    p_payer_member_id UUID,
    p_shares JSONB,
    p_occurred_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_expense_id UUID;
    v_tx_id UUID := NULL;
    v_payer_is_self BOOLEAN := false;
    v_self_share BIGINT := 0;
    v_share_item JSONB;
    v_member_id UUID;
    v_amount_due BIGINT;
    v_member_is_self BOOLEAN;
    v_receipt JSONB;
    v_new_rev BIGINT;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesi autentikasi tidak valid';
    END IF;

    SELECT result INTO v_receipt FROM public.mutation_receipts 
    WHERE user_id = v_user_id AND operation_id = p_operation_id;
    IF FOUND THEN
        RETURN v_receipt;
    END IF;

    IF p_total_amount <= 0 THEN
        RAISE EXCEPTION 'Total bon patungan harus lebih besar dari 0';
    END IF;

    SELECT is_self INTO v_payer_is_self
    FROM public.split_members
    WHERE id = p_payer_member_id AND group_id = p_group_id AND user_id = v_user_id AND deleted_at IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Anggota pembayar tidak valid';
    END IF;

    v_expense_id := gen_random_uuid();
    INSERT INTO public.split_expenses (
        id, user_id, group_id, title, total_amount, occurred_at, split_method, category_id, status, version
    ) VALUES (
        v_expense_id, v_user_id, p_group_id, p_title, p_total_amount, p_occurred_at, p_split_method, p_category_id, 'finalized', 1
    );

    -- Simpan pembagian porsi masing-masing anggota
    FOR v_share_item IN SELECT * FROM jsonb_array_elements(p_shares)
    LOOP
        v_member_id := (v_share_item->>'member_id')::UUID;
        v_amount_due := (v_share_item->>'amount_due')::BIGINT;

        INSERT INTO public.split_shares (
            id, user_id, split_expense_id, member_id, amount_due, version
        ) VALUES (
            gen_random_uuid(), v_user_id, v_expense_id, v_member_id, v_amount_due, 1
        );

        SELECT is_self INTO v_member_is_self
        FROM public.split_members
        WHERE id = v_member_id AND user_id = v_user_id;

        IF v_member_is_self THEN
            v_self_share := v_amount_due;
        END IF;
    END LOOP;

    -- Jika pengguna sendiri yang menalangi ke kasir, catat ke buku besar
    IF v_payer_is_self AND p_wallet_id IS NOT NULL THEN
        v_tx_id := gen_random_uuid();
        INSERT INTO public.transactions (
            id, user_id, kind, occurred_at, note, source, version
        ) VALUES (
            v_tx_id, v_user_id, 'split_payment', p_occurred_at, 'Patungan: ' || p_title, 'manual', 1
        );

        -- Porsi makan/belanja pribadi masuk sebagai laporan expense
        IF v_self_share > 0 AND p_category_id IS NOT NULL THEN
            INSERT INTO public.transaction_entries (
                id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, category_id, split_expense_id, version
            ) VALUES (
                gen_random_uuid(), v_user_id, v_tx_id, p_wallet_id, -v_self_share, 'expense', v_self_share, p_category_id, v_expense_id, 1
            );
        END IF;

        -- Sisa talangan teman memotong kas dompet tetapi report_kind = 'none' (bukan beban pribadi)
        IF (p_total_amount - v_self_share) > 0 THEN
            INSERT INTO public.transaction_entries (
                id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, split_expense_id, version
            ) VALUES (
                gen_random_uuid(), v_user_id, v_tx_id, p_wallet_id, -(p_total_amount - v_self_share), 'none', 0, v_expense_id, 1
            );
        END IF;
    END IF;

    INSERT INTO public.split_payments (
        id, user_id, split_expense_id, member_id, amount, transaction_id, version
    ) VALUES (
        gen_random_uuid(), v_user_id, v_expense_id, p_payer_member_id, p_total_amount, v_tx_id, 1
    );

    v_new_rev := public._lock_and_bump_sync(v_user_id, p_operation_id, jsonb_build_object(
        'upserted_split_expenses', jsonb_build_array(v_expense_id)
    ));

    v_receipt := jsonb_build_object(
        'status', 'success',
        'operation_id', p_operation_id,
        'revision', v_new_rev,
        'split_expense_id', v_expense_id,
        'transaction_id', v_tx_id
    );

    INSERT INTO public.mutation_receipts (user_id, operation_id, request_hash, result)
    VALUES (v_user_id, p_operation_id, 'hash_canonical', v_receipt);

    RETURN v_receipt;
END;
$$;

-- 10. Kebijakan RLS INSERT & UPDATE hanya untuk tabel Master / Non-Ledger
-- (Tabel transactions, transaction_entries, wallets, budgets, budget_allocations, sync_state tetap dikunci untuk RPC saja)
DO $$
DECLARE
    tbl text;
    master_tables text[] := ARRAY[
        'profiles',
        'categories',
        'financial_periods',
        'recurring_rules',
        'recurring_occurrences',
        'debts',
        'split_groups',
        'split_members',
        'split_settlements',
        'goals'
    ];
BEGIN
    FOREACH tbl IN ARRAY master_tables
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'p_insert_own_' || tbl, tbl);
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);',
            'p_insert_own_' || tbl,
            tbl
        );

        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'p_update_own_' || tbl, tbl);
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
            'p_update_own_' || tbl,
            tbl
        );
    END LOOP;
END;
$$;
