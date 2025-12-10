import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, UserProfile } from '../constants';

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    // If profile doesn't exist, create one (fallback for legacy or sync issues)
    if (error.code === 'PGRST116') {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && user.email) {
          // Fallback name if not found
          return createInitialProfile(userId, user.email, user.user_metadata?.full_name || 'User');
      }
    }
    console.error('Error fetching profile:', error);
    return null;
  }

  return data as UserProfile;
};

export const createInitialProfile = async (userId: string, email: string, fullName?: string): Promise<UserProfile | null> => {
  const newProfile: UserProfile = {
    id: userId,
    email: email,
    full_name: fullName || 'BrandViz User',
    credits: 3, // Free starter credits
    plan: 'free'
  };

  // Using upsert to prevent errors if race conditions occur
  const { data, error } = await supabase
    .from('profiles')
    .upsert([newProfile])
    .select()
    .single();

  if (error) {
    console.error('Error creating profile:', error);
    return null;
  }

  return data as UserProfile;
};

export const updateUserCredits = async (userId: string, newAmount: number) => {
  const { error } = await supabase
    .from('profiles')
    .update({ credits: newAmount })
    .eq('id', userId);

  if (error) throw error;
};

export const incrementUserCredits = async (userId: string, amountToAdd: number, planName?: string) => {
  // First get current credits
  const { data: profile, error: fetchError } = await supabase
    .from('profiles')
    .select('credits')
    .eq('id', userId)
    .single();

  if (fetchError || !profile) throw new Error("Could not fetch user profile");

  const updates: any = {
    credits: profile.credits + amountToAdd
  };
  
  if (planName) {
    updates.plan = planName;
  }

  const { error: updateError } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId);

  if (updateError) throw updateError;
};