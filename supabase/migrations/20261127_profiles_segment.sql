-- LUXURY / TİCARİ specialty etiketi (Excel LUXURY/TİCARİ sütunu)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS segment text;

COMMENT ON COLUMN public.profiles.segment IS
  'Specialty etiketi: LUXURY | TİCARİ | null';
