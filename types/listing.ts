export type ListingStatus = "available" | "claimed" | "completed";

export interface Listing {
  _id: string;
  posted_by: string;
  title: string;
  quantity: number;
  category: string;
  description: string;
  image_url: string;
  claimed_by: string | null;
  zipcode: string;
  instructions: string;
  status: ListingStatus;
  created_at: string;
  updated_at: string;
  claimed_at: string | null;
}

export interface CreateListingInput {
  posted_by?: string;
  title?: string;
  quantity?: number;
  category?: string;
  description?: string;
  image_url?: string;
  zipcode?: string;
  instructions?: string;
}

export interface UpdateListingInput {
  _id: string;
  posted_by?: string;
  title?: string;
  quantity?: number;
  category?: string;
  description?: string;
  image_url?: string;
  zipcode?: string;
  instructions?: string;
  status?: ListingStatus;
  claimed_by?: string | null;
  claimed_at?: string | null;
}

