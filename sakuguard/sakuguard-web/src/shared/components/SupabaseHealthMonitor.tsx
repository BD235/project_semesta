import { useEffect } from 'react';
import { supabase } from '@/shared/lib/supabase';

export default function SupabaseHealthMonitor() {
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        // Simple health RPC – you may need to create this function in Supabase
        const { data, error } = await supabase.rpc('health_check');
        if (error) console.error('Supabase health error:', error);
        else console.debug('Supabase health ok:', data);
      } catch (e) {
        console.error('Supabase health exception:', e);
      }
    }, 30_000); // every 30 seconds

    return () => clearInterval(interval);
  }, []);

  // No UI rendered
  return null;
}
