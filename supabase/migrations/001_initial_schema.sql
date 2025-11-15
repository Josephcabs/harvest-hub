-- ============================================
-- Harvest Hub Database Schema
-- ============================================
-- This migration creates the public schema tables
-- and sets up relationships with auth.users
-- ============================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- Create ListingStatus enum
-- ============================================
CREATE TYPE listing_status AS ENUM ('available', 'claimed', 'completed');

-- ============================================
-- Create profiles table
-- ============================================
-- This table has a 1:1 relationship with auth.users
-- The id column references auth.users.id
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT,
  last_name TEXT,
  email TEXT, -- Optional cached copy; source of truth is auth.users.email
  zipcode TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW()
);

-- Create index on zipcode for faster location-based queries
CREATE INDEX IF NOT EXISTS profiles_zip_idx ON public.profiles(zipcode);

-- ============================================
-- Create listings table
-- ============================================
CREATE TABLE IF NOT EXISTS public.listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  posted_by_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  quantity INTEGER, -- weight (lbs) or servings
  category TEXT NOT NULL, -- e.g. 'produce' | 'meal' | custom categories
  description TEXT,
  image_url TEXT,
  zipcode TEXT,
  instructions TEXT,
  status listing_status NOT NULL DEFAULT 'available',
  claimed_at TIMESTAMPTZ(6),
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  claimed_by_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS listings_posted_by_idx ON public.listings(posted_by_id);
CREATE INDEX IF NOT EXISTS listings_claimed_by_idx ON public.listings(claimed_by_id);
CREATE INDEX IF NOT EXISTS listings_status_idx ON public.listings(status);
CREATE INDEX IF NOT EXISTS listings_zip_idx ON public.listings(zipcode);

-- ============================================
-- Row Level Security (RLS) Policies
-- ============================================

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read all profiles, but only update their own
CREATE POLICY "Users can view all profiles"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Enable RLS on listings
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

-- Listings: Users can read all listings
CREATE POLICY "Users can view all listings"
  ON public.listings FOR SELECT
  USING (true);

-- Users can create listings
CREATE POLICY "Users can create listings"
  ON public.listings FOR INSERT
  WITH CHECK (auth.uid() = posted_by_id);

-- Users can update their own listings or claim available listings
CREATE POLICY "Users can update their own listings"
  ON public.listings FOR UPDATE
  USING (
    auth.uid() = posted_by_id OR
    (auth.uid() = claimed_by_id AND status = 'claimed')
  );

-- Users can delete their own listings
CREATE POLICY "Users can delete their own listings"
  ON public.listings FOR DELETE
  USING (auth.uid() = posted_by_id);

-- ============================================
-- Functions and Triggers
-- ============================================

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for profiles updated_at
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Trigger for listings updated_at
CREATE TRIGGER set_listings_updated_at
  BEFORE UPDATE ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Function to automatically create a profile when a user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, zipcode)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name',
    NEW.raw_user_meta_data->>'zipcode'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

