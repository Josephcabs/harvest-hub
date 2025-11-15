// Database types matching the Prisma schema

export type ListingStatus = 'available' | 'claimed' | 'completed';

export interface AuthUser {
  id: string;
  email: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  zipcode: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Listing {
  id: string;
  posted_by_id: string;
  title: string;
  quantity: number | null;
  category: string;
  description: string | null;
  image_url: string | null;
  zipcode: string | null;
  instructions: string | null;
  status: ListingStatus;
  claimed_at: string | null;
  created_at: string;
  updated_at: string;
  claimed_by_id: string | null;
}

// Database schema types for Supabase
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Profile, 'id' | 'created_at'>> & {
          updated_at?: string;
        };
      };
      listings: {
        Row: Listing;
        Insert: Omit<Listing, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Listing, 'id' | 'created_at'>> & {
          updated_at?: string;
        };
      };
    };
    Enums: {
      listing_status: ListingStatus;
    };
  };
}

