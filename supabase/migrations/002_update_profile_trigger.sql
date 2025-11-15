-- ============================================
-- Update profile trigger to include metadata
-- ============================================
-- This migration updates the handle_new_user function
-- to extract first_name, last_name, and zipcode from
-- user metadata when creating profiles
-- ============================================

-- Update the function to extract metadata from raw_user_meta_data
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

-- Optional: Update existing profiles that have null first_name/last_name/zipcode
-- but have the data in auth.users.raw_user_meta_data
-- Uncomment the following if you want to backfill existing profiles:

-- UPDATE public.profiles p
-- SET 
--   first_name = COALESCE(p.first_name, (SELECT raw_user_meta_data->>'first_name' FROM auth.users WHERE id = p.id)),
--   last_name = COALESCE(p.last_name, (SELECT raw_user_meta_data->>'last_name' FROM auth.users WHERE id = p.id)),
--   zipcode = COALESCE(p.zipcode, (SELECT raw_user_meta_data->>'zipcode' FROM auth.users WHERE id = p.id))
-- WHERE p.first_name IS NULL OR p.last_name IS NULL OR p.zipcode IS NULL;

