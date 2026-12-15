import { supabase } from '@/lib/supabase';

export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_own_account');

  if (error) {
    throw error;
  }

  try {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      console.warn('[account] local session clear failed:', error.message);
    }
  } catch (error) {
    console.warn(
      '[account] local session clear failed:',
      error instanceof Error ? error.message : error
    );
  }
}
