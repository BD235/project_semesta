-- ====================================================================
-- SAKUGUARD V3 — SINGLE-USER PERSONAL SEED DATA (COMPLETE)
-- ====================================================================

DO $$
DECLARE
    v_owner_id UUID := '11111111-1111-4111-8111-111111111111';
    v_owner_email TEXT := 'bdicky@sakuguard.local';
    v_owner_password TEXT := 'SakuGuard123!';
    v_period_id UUID := '55555555-5555-4555-8555-555555555551';
    v_wallet_cash UUID := '33333333-3333-4333-8333-333333333331';
    v_wallet_bca UUID := '33333333-3333-4333-8333-333333333332';
    v_wallet_gopay UUID := '33333333-3333-4333-8333-333333333333';
    v_cat_makan UUID := '44444444-4444-4444-8444-444444444441';
    v_cat_trans UUID := '44444444-4444-4444-8444-444444444442';
    v_cat_kos UUID := '44444444-4444-4444-8444-444444444443';
    v_cat_tagihan UUID := '44444444-4444-4444-8444-444444444444';
    v_cat_hiburan UUID := '44444444-4444-4444-8444-444444444447';
    v_cat_admin UUID := '44444444-4444-4444-8444-444444444448';
    v_cat_gaji UUID := '44444444-4444-4444-8444-444444444445';
    v_cat_freelance UUID := '44444444-4444-4444-8444-444444444446';
BEGIN
    -- 1. Buat akun pemilik tunggal di auth.users
    INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        v_owner_id,
        'authenticated',
        'authenticated',
        v_owner_email,
        extensions.crypt(v_owner_password, extensions.gen_salt('bf')),
        timezone('utc'::text, now()),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"display_name":"B. Dicky (Owner)"}'::jsonb,
        timezone('utc'::text, now()),
        timezone('utc'::text, now()),
        '',
        '',
        '',
        ''
    )
    ON CONFLICT (id) DO NOTHING;

    -- 2. Buat identitas email di auth.identities
    INSERT INTO auth.identities (
        id,
        user_id,
        provider_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
    ) VALUES (
        v_owner_id,
        v_owner_id,
        v_owner_id::text,
        jsonb_build_object(
            'sub', v_owner_id::text,
            'email', v_owner_email,
            'email_verified', true,
            'phone_verified', false
        ),
        'email',
        timezone('utc'::text, now()),
        timezone('utc'::text, now()),
        timezone('utc'::text, now())
    )
    ON CONFLICT (provider_id, provider) DO NOTHING;

    -- 3. Profil pemilik tunggal
    INSERT INTO public.profiles (
        id,
        user_id,
        display_name,
        timezone,
        currency,
        cycle_type,
        income_day,
        onboarding_completed_at
    ) VALUES (
        '22222222-2222-4222-8222-222222222221',
        v_owner_id,
        'B. Dicky (Owner)',
        'Asia/Jakarta',
        'IDR',
        'monthly',
        1,
        timezone('utc'::text, now())
    )
    ON CONFLICT (user_id) DO NOTHING;

    -- 4. Dompet awal (Wallets)
    INSERT INTO public.wallets (id, user_id, name, kind, include_in_spendable)
    VALUES
        (v_wallet_cash, v_owner_id, 'Dompet Tunai', 'cash', true),
        (v_wallet_bca, v_owner_id, 'Bank BCA', 'bank', true),
        (v_wallet_gopay, v_owner_id, 'GoPay', 'ewallet', true)
    ON CONFLICT (id) DO NOTHING;

    -- 5. Kategori awal (Categories)
    INSERT INTO public.categories (id, user_id, name, kind, is_essential, icon_key, sort_order)
    VALUES
        (v_cat_makan, v_owner_id, 'Makan & Minum', 'expense', true, 'utensils', 1),
        (v_cat_trans, v_owner_id, 'Transportasi', 'expense', true, 'bus', 2),
        (v_cat_kos, v_owner_id, 'Kebutuhan Kos', 'expense', true, 'home', 3),
        (v_cat_tagihan, v_owner_id, 'Tagihan & Internet', 'expense', true, 'wifi', 4),
        (v_cat_hiburan, v_owner_id, 'Belanja & Hiburan', 'expense', false, 'shopping-bag', 5),
        (v_cat_admin, v_owner_id, 'Biaya Admin Bank', 'expense', false, 'receipt', 6),
        (v_cat_gaji, v_owner_id, 'Uang Saku / Gaji', 'income', false, 'wallet', 1),
        (v_cat_freelance, v_owner_id, 'Pendapatan Freelance', 'income', false, 'briefcase', 2)
    ON CONFLICT (id) DO NOTHING;

    -- 6. Periode Finansial Aktif Bulan Berjalan
    INSERT INTO public.financial_periods (id, user_id, start_date, end_date, timezone_snapshot, status)
    VALUES (
        v_period_id,
        v_owner_id,
        date_trunc('month', CURRENT_DATE)::date,
        (date_trunc('month', CURRENT_DATE) + interval '1 month')::date,
        'Asia/Jakarta',
        'open'
    )
    ON CONFLICT (id) DO NOTHING;

    -- 7. Transaksi Awal (Saldo Awal + Contoh Mutasi Nyata)
    INSERT INTO public.transactions (id, user_id, kind, occurred_at, note, source)
    VALUES
        ('66666666-6666-4666-8666-666666666661', v_owner_id, 'income', timezone('utc'::text, now() - interval '5 days'), 'Uang Saku & Gaji Bulanan', 'manual'),
        ('66666666-6666-4666-8666-666666666662', v_owner_id, 'opening_balance', timezone('utc'::text, now() - interval '5 days'), 'Saldo Awal Dompet Tunai', 'manual'),
        ('66666666-6666-4666-8666-666666666663', v_owner_id, 'opening_balance', timezone('utc'::text, now() - interval '5 days'), 'Saldo Awal GoPay', 'manual'),
        ('66666666-6666-4666-8666-666666666664', v_owner_id, 'expense', timezone('utc'::text, now() - interval '3 days'), 'Makan Siang Nasi Padang', 'manual'),
        ('66666666-6666-4666-8666-666666666665', v_owner_id, 'expense', timezone('utc'::text, now() - interval '2 days'), 'Bensin & Ojek Kampus', 'manual'),
        ('66666666-6666-4666-8666-666666666666', v_owner_id, 'expense', timezone('utc'::text, now() - interval '1 day'), 'Paket Internet Bulanan', 'manual')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.transaction_entries (id, user_id, transaction_id, wallet_id, amount, report_kind, report_amount, category_id)
    VALUES
        ('67777777-7777-4777-8777-777777777771', v_owner_id, '66666666-6666-4666-8666-666666666661', v_wallet_bca, 3500000, 'income', 3500000, v_cat_gaji),
        ('67777777-7777-4777-8777-777777777772', v_owner_id, '66666666-6666-4666-8666-666666666662', v_wallet_cash, 450000, 'none', 0, NULL),
        ('67777777-7777-4777-8777-777777777773', v_owner_id, '66666666-6666-4666-8666-666666666663', v_wallet_gopay, 250000, 'none', 0, NULL),
        ('67777777-7777-4777-8777-777777777774', v_owner_id, '66666666-6666-4666-8666-666666666664', v_wallet_cash, -32000, 'expense', 32000, v_cat_makan),
        ('67777777-7777-4777-8777-777777777775', v_owner_id, '66666666-6666-4666-8666-666666666665', v_wallet_gopay, -28000, 'expense', 28000, v_cat_trans),
        ('67777777-7777-4777-8777-777777777776', v_owner_id, '66666666-6666-4666-8666-666666666666', v_wallet_bca, -150000, 'expense', 150000, v_cat_tagihan)
    ON CONFLICT (id) DO NOTHING;

    -- 8. Budgets & Budget Allocations
    INSERT INTO public.budgets (id, user_id, period_id, category_id, rollover_policy)
    VALUES
        ('77777777-7777-4777-8777-777777777771', v_owner_id, v_period_id, v_cat_makan, 'none'),
        ('77777777-7777-4777-8777-777777777772', v_owner_id, v_period_id, v_cat_trans, 'none'),
        ('77777777-7777-4777-8777-777777777773', v_owner_id, v_period_id, v_cat_tagihan, 'none'),
        ('77777777-7777-4777-8777-777777777774', v_owner_id, v_period_id, v_cat_hiburan, 'none')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.budget_allocations (id, user_id, budget_id, amount, reason, operation_id)
    VALUES
        ('78888888-8888-4888-8888-888888888881', v_owner_id, '77777777-7777-4777-8777-777777777771', 1200000, 'initial', '78888888-8888-4888-8888-888888888881'),
        ('78888888-8888-4888-8888-888888888882', v_owner_id, '77777777-7777-4777-8777-777777777772', 400000, 'initial', '78888888-8888-4888-8888-888888888882'),
        ('78888888-8888-4888-8888-888888888883', v_owner_id, '77777777-7777-4777-8777-777777777773', 350000, 'initial', '78888888-8888-4888-8888-888888888883'),
        ('78888888-8888-4888-8888-888888888884', v_owner_id, '77777777-7777-4777-8777-777777777774', 300000, 'initial', '78888888-8888-4888-8888-888888888884')
    ON CONFLICT (id) DO NOTHING;

    -- 9. Tagihan Berulang (Recurring Rules & Planned Occurrences)
    INSERT INTO public.recurring_rules (id, user_id, name, kind, amount, wallet_id, category_id, frequency, interval_count, anchor_date, next_due_date, mode, is_active)
    VALUES
        ('88888888-8888-4888-8888-888888888881', v_owner_id, 'Sewa Kos Bulanan', 'expense', 850000, v_wallet_bca, v_cat_kos, 'monthly', 1, CURRENT_DATE, (CURRENT_DATE + interval '7 days')::date, 'remind_only', true)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.recurring_occurrences (id, user_id, rule_id, due_date, expected_amount, status)
    VALUES
        ('89999999-9999-4999-8999-999999999991', v_owner_id, '88888888-8888-4888-8888-888888888881', (CURRENT_DATE + interval '7 days')::date, 850000, 'planned')
    ON CONFLICT (id) DO NOTHING;

    -- 10. Goals & Goal Contributions
    INSERT INTO public.goals (id, user_id, name, target_amount, deadline, status)
    VALUES
        ('99999999-9999-4999-8999-999999999991', v_owner_id, 'Dana Darurat Mahasiswa', 3000000, (CURRENT_DATE + interval '180 days')::date, 'active'),
        ('99999999-9999-4999-8999-999999999992', v_owner_id, 'Upgrade SSD & RAM Laptop', 1200000, (CURRENT_DATE + interval '90 days')::date, 'active')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.goal_contributions (id, user_id, goal_id, wallet_id, amount, contributed_at)
    VALUES
        ('9aaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', v_owner_id, '99999999-9999-4999-8999-999999999991', v_wallet_bca, 500000, timezone('utc'::text, now() - interval '4 days')),
        ('9aaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', v_owner_id, '99999999-9999-4999-8999-999999999992', v_wallet_bca, 300000, timezone('utc'::text, now() - interval '2 days'))
    ON CONFLICT (id) DO NOTHING;

    -- 11. Catatan Utang & Piutang (Debts)
    INSERT INTO public.debts (id, user_id, direction, counterparty_name, principal_amount, opened_on, due_date, note)
    VALUES
        ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', v_owner_id, 'owed_to_me', 'Rian (Teman Kampus)', 150000, (CURRENT_DATE - interval '3 days')::date, (CURRENT_DATE + interval '10 days')::date, 'Talangan buku praktikum & fotokopi'),
        ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', v_owner_id, 'i_owe', 'Budi (Koordinator Kelompok)', 75000, (CURRENT_DATE - interval '2 days')::date, (CURRENT_DATE + interval '5 days')::date, 'Patungan sewa studio foto')
    ON CONFLICT (id) DO NOTHING;

    -- 12. Grup Patungan (Split Groups & Split Members)
    INSERT INTO public.split_groups (id, user_id, name, description)
    VALUES
        ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', v_owner_id, 'Makan Bareng Kelompok Skripsi', 'Catatan patungan makan siang dan ngopi bareng tim skripsi')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.split_members (id, user_id, group_id, display_name, is_self)
    VALUES
        ('bccccccc-cccc-4ccc-8ccc-ccccccccccc1', v_owner_id, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', 'Saya (Dicky)', true),
        ('bccccccc-cccc-4ccc-8ccc-ccccccccccc2', v_owner_id, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', 'Rian', false),
        ('bccccccc-cccc-4ccc-8ccc-ccccccccccc3', v_owner_id, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', 'Siti', false)
    ON CONFLICT (id) DO NOTHING;
END;
$$;
