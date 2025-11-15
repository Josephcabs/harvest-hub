-- ============================================
-- Create messages table for persistent chats
-- ============================================

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  from_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  to_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS messages_listing_idx ON public.messages(listing_id);
CREATE INDEX IF NOT EXISTS messages_from_user_idx ON public.messages(from_user_id);
CREATE INDEX IF NOT EXISTS messages_to_user_idx ON public.messages(to_user_id);
CREATE INDEX IF NOT EXISTS messages_created_at_idx ON public.messages(created_at);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can read their messages"
  ON public.messages
  FOR SELECT
  USING (
    auth.uid() IN (from_user_id, to_user_id)
  );

CREATE POLICY "Senders can insert their messages"
  ON public.messages
  FOR INSERT
  WITH CHECK (auth.uid() = from_user_id);
