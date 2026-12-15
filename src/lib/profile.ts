import { supabase } from '@/lib/supabase';

export type Profile = {
  username: string;
  createdAt: string;
};

export async function fetchMyProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('username, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) {
    return null;
  }

  return { username: data.username, createdAt: data.created_at };
}

export async function changePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    throw error;
  }
}

export async function changeUsername(userId: string, username: string): Promise<string> {
  const next = username.trim().toLowerCase();
  const { data, error } = await supabase
    .from('profiles')
    .update({ username: next })
    .eq('id', userId)
    .select('username')
    .single();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error('Your profile was not found.');
  }

  return data.username;
}

export async function checkUsernameAvailable(username: string): Promise<boolean | null> {
  const { data, error } = await supabase.rpc('username_available', {
    candidate: username.trim(),
  });

  if (error) {
    return null;
  }

  return data === true;
}
