import { createClient } from './server';
import type { Profile, Listing, ListingStatus } from './types';

/**
 * Profile Queries
 */
export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Error fetching profile:', error);
    return null;
  }

  return data;
}

export async function updateProfile(
  userId: string,
  updates: Partial<Profile>
): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Error updating profile:', error);
    return null;
  }

  return data;
}

/**
 * Listing Queries
 */
export async function getListings(filters?: {
  status?: ListingStatus;
  zipcode?: string;
  postedBy?: string;
  claimedBy?: string;
}): Promise<Listing[]> {
  const supabase = await createClient();
  let query = supabase.from('listings').select('*');

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }

  if (filters?.zipcode) {
    query = query.eq('zipcode', filters.zipcode);
  }

  if (filters?.postedBy) {
    query = query.eq('posted_by_id', filters.postedBy);
  }

  if (filters?.claimedBy) {
    query = query.eq('claimed_by_id', filters.claimedBy);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching listings:', error);
    return [];
  }

  return data || [];
}

export async function getListing(listingId: string): Promise<Listing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .eq('id', listingId)
    .single();

  if (error) {
    console.error('Error fetching listing:', error);
    return null;
  }

  return data;
}

export async function createListing(
  listing: Omit<Listing, 'id' | 'created_at' | 'updated_at' | 'claimed_at'>
): Promise<Listing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('listings')
    .insert(listing)
    .select()
    .single();

  if (error) {
    console.error('Error creating listing:', error);
    return null;
  }

  return data;
}

export async function updateListing(
  listingId: string,
  updates: Partial<Listing>
): Promise<Listing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('listings')
    .update(updates)
    .eq('id', listingId)
    .select()
    .single();

  if (error) {
    console.error('Error updating listing:', error);
    return null;
  }

  return data;
}

export async function claimListing(
  listingId: string,
  userId: string
): Promise<Listing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('listings')
    .update({
      claimed_by_id: userId,
      status: 'claimed',
      claimed_at: new Date().toISOString(),
    })
    .eq('id', listingId)
    .eq('status', 'available') // Only allow claiming available listings
    .select()
    .single();

  if (error) {
    console.error('Error claiming listing:', error);
    return null;
  }

  return data;
}

export async function deleteListing(listingId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.from('listings').delete().eq('id', listingId);

  if (error) {
    console.error('Error deleting listing:', error);
    return false;
  }

  return true;
}

