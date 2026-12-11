import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/shared/lib/supabase';

export function useWalletAndCategoryOptions(enabled: boolean) {
  return useQuery({
    queryKey: ['wallet-category-options'],
    queryFn: async () => {
      const [wRes, cRes] = await Promise.all([
        supabase
          .from('wallets')
          .select('id, name, kind')
          .is('deleted_at', null)
          .is('archived_at', null)
          .order('name', { ascending: true }),
        supabase
          .from('categories')
          .select('id, name, kind, is_essential, sort_order')
          .is('deleted_at', null)
          .order('sort_order', { ascending: true }),
      ]);
      if (wRes.error) throw wRes.error;
      if (cRes.error) throw cRes.error;
      return {
        wallets: wRes.data ?? [],
        categories: cRes.data ?? [],
        expenseCategories: (cRes.data ?? []).filter(
          (c) => c.kind === 'expense',
        ),
      };
    },
    enabled,
  });
}
