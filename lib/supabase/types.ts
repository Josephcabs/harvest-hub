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
export interface Claim {
  id: string;
  listing_id: string;
  claimer_id: string;
  claimed_at: string;
  fulfilled_at: string | null;
  verification_code: string;
  image_url: string | null;
  ai_label: string | null;
  ai_confidence: number | null;
  ai_similarity: number | null;
  ai_flag: string | null;
}

export interface Message {
  id: string;
  listing_id: string | null;
  from_user_id: string;
  to_user_id: string;
  message: string;
  created_at: string;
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
      claims: {
        Row: Claim;
        Insert: {
          id?: string;
          listing_id: string;
          claimer_id: string;
          claimed_at?: string;
          fulfilled_at?: string | null;
          verification_code?: string;
          image_url?: string | null;
          ai_label?: string | null;
          ai_confidence?: number | null;
          ai_similarity?: number | null;
          ai_flag?: string | null;
        };
        Update: Partial<Omit<Claim, 'id'>>;
      };
      messages: {
        Row: Message;
        Insert: {
          id?: string;
          listing_id?: string | null;
          from_user_id: string;
          to_user_id: string;
          message: string;
          created_at?: string;
        };
        Update: Partial<Omit<Message, 'id'>>;
      };
    };
    Enums: {
      listing_status: ListingStatus;
    };
  };
}
