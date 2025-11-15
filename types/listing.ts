export type ListingStatus = "available" | "claimed" | "completed";

export interface Listing {
  id: string;
  posted_by_id: string;
  title: string;
  quantity: number;
  category: string;
  description: string;
  image_url: string;
  claimed_by_id: string | null;
  zipcode: string;
  instructions: string;
  status: ListingStatus;
  created_at: string;
  updated_at: string;
  claimed_at: string | null;
}

export interface CreateListingInput {
  posted_by_id?: string;
  title?: string;
  quantity?: number;
  category?: string;
  description?: string;
  image_url?: string;
  zipcode?: string;
  instructions?: string;
}

export interface UpdateListingInput {
  id: string;
  posted_by_id?: string;
  title?: string;
  quantity?: number;
  category?: string;
  description?: string;
  image_url?: string;
  zipcode?: string;
  instructions?: string;
  status?: ListingStatus;
  claimed_by_id?: string | null;
  claimed_at?: string | null;
}

