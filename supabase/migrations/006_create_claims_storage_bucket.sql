-- ============================================
-- Create storage bucket for claim images
-- ============================================

-- Create the storage bucket (if it doesn't exist)
-- Note: This needs to be run in Supabase dashboard or via Supabase CLI
-- The bucket should be created manually in the Supabase dashboard:
-- 1. Go to Storage
-- 2. Create new bucket named "claims.images"
-- 3. Make it public
-- 4. Set file size limit to 5MB
-- 5. Allow MIME types: image/jpeg, image/png, image/webp, image/gif

-- Storage policies for claim images
-- Drop existing policies if they exist (for idempotency)
DROP POLICY IF EXISTS "Users can upload claim images to their own claims" ON storage.objects;
DROP POLICY IF EXISTS "Users can view claim images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own claim images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own claim images" ON storage.objects;

-- Allow authenticated users to upload images to their own claim folders
-- Path format: claims/{claimId}/{fileName}
CREATE POLICY "Users can upload claim images to their own claims"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'claims.images' AND
  name LIKE 'claims/%' AND
  EXISTS (
    SELECT 1 FROM public.claims c
    WHERE c.id::text = split_part(name, '/', 2)
    AND c.claimer_id = auth.uid()
  )
);

-- Allow users to read their own claim images or images from claims on their listings
CREATE POLICY "Users can view claim images"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'claims.images' AND
  name LIKE 'claims/%' AND
  (
    EXISTS (
      SELECT 1 FROM public.claims c
      WHERE c.id::text = split_part(name, '/', 2)
      AND c.claimer_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.claims c
      JOIN public.listings l ON l.id = c.listing_id
      WHERE c.id::text = split_part(name, '/', 2)
      AND l.posted_by_id = auth.uid()
    )
  )
);

-- Allow users to update their own claim images
CREATE POLICY "Users can update their own claim images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'claims.images' AND
  name LIKE 'claims/%' AND
  EXISTS (
    SELECT 1 FROM public.claims c
    WHERE c.id::text = split_part(name, '/', 2)
    AND c.claimer_id = auth.uid()
  )
);

-- Allow users to delete their own claim images
CREATE POLICY "Users can delete their own claim images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'claims.images' AND
  name LIKE 'claims/%' AND
  EXISTS (
    SELECT 1 FROM public.claims c
    WHERE c.id::text = split_part(name, '/', 2)
    AND c.claimer_id = auth.uid()
  )
);

