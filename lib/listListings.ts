import type { Listing, ListingStatus } from "@/types/listing";
import { createClient } from "./supabase/server";

export interface ListListingsFilters {
  status?: ListingStatus;
  category?: string;
  zipcode?: string;
}

export async function listListings(filters: ListListingsFilters): Promise<Listing[]> {
  const supabase = await createClient();
  let query = supabase.from('listings').select('*');

  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  if (filters.category) {
    query = query.eq('category', filters.category);
  }

  if (filters.zipcode) {
    query = query.eq('zipcode', filters.zipcode);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch listings: ${error.message}`);
  }

  if (!data) {
    throw new Error("Query succeeded but no data returned from Supabase.");
  }

  return data as Listing[];
}