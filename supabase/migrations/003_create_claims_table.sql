-- ============================================
-- Create claims table to capture listing pickups
-- ============================================

CREATE TABLE IF NOT EXISTS public.claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  claimer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  claimed_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  fulfilled_at TIMESTAMPTZ(6),
  verification_code TEXT NOT NULL DEFAULT gen_random_uuid()::text
);

CREATE INDEX IF NOT EXISTS claims_listing_idx ON public.claims(listing_id);
CREATE INDEX IF NOT EXISTS claims_claimer_idx ON public.claims(claimer_id);
CREATE UNIQUE INDEX IF NOT EXISTS claims_unique_open_listing
  ON public.claims(listing_id)
  WHERE fulfilled_at IS NULL;

ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their claims or their listings' claims"
  ON public.claims FOR SELECT
  USING (
    auth.uid() = claimer_id OR
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND l.posted_by_id = auth.uid()
    )
  );

CREATE POLICY "Users can create claims for themselves"
  ON public.claims FOR INSERT
  WITH CHECK (auth.uid() = claimer_id);

CREATE POLICY "Users can update their own claims"
  ON public.claims FOR UPDATE
  USING (auth.uid() = claimer_id)
  WITH CHECK (auth.uid() = claimer_id);

CREATE POLICY "Listing owners can update claims tied to their listings"
  ON public.claims FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND l.posted_by_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND l.posted_by_id = auth.uid()
    )
  );

-- ============================================
-- Listing synchronization helpers
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_claim_created()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.listings
  SET
    claimed_by_id = NEW.claimer_id,
    claimed_at = COALESCE(NEW.claimed_at, NOW()),
    status = 'claimed'
  WHERE id = NEW.listing_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_claim_created
  AFTER INSERT ON public.claims
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_claim_created();

CREATE OR REPLACE FUNCTION public.handle_claim_fulfilled()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.fulfilled_at IS NOT NULL THEN
    UPDATE public.listings
    SET status = 'completed'
    WHERE id = NEW.listing_id
      AND claimed_by_id = NEW.claimer_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_claim_updated
  AFTER UPDATE OF fulfilled_at ON public.claims
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_claim_fulfilled();
