-- ============================================
-- Add AI verification results to claims table
-- ============================================

ALTER TABLE public.claims
ADD COLUMN IF NOT EXISTS ai_label TEXT,
ADD COLUMN IF NOT EXISTS ai_confidence NUMERIC(3, 2),
ADD COLUMN IF NOT EXISTS ai_similarity NUMERIC(3, 2),
ADD COLUMN IF NOT EXISTS ai_flag TEXT;

