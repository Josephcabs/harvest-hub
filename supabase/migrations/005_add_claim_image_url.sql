-- ============================================
-- Add image_url column to claims table
-- ============================================

ALTER TABLE public.claims
ADD COLUMN IF NOT EXISTS image_url TEXT;

