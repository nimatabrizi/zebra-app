-- =============================================================================
-- deal_closings erişim: Bektaş Önal / Çiğdem Yurtman isim eşleşmesini güçlendir.
-- Orta ad, ters sıra, NBSP, tire ve Türkçe karakter varyantlarını kapsar.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.normalize_person_key(raw text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT trim(
    both ' '
    FROM regexp_replace(
      translate(
        lower(
          translate(trim(both FROM COALESCE(raw, '')), 'İI' || CHR(160), 'ii ')
        ),
        'çğıöşüâêîôû',
        'cgiosuaeiou'
      ),
      '[^a-z0-9]+',
      ' ',
      'g'
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.person_key_matches_allowlist(
  raw_name text,
  allowlist_name text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN public.normalize_person_key(raw_name) = allowlist_name THEN true
    WHEN public.normalize_person_key(raw_name) LIKE allowlist_name || ' %' THEN true
    ELSE (
      SELECT bool_and(
        (' ' || public.normalize_person_key(raw_name) || ' ')
          LIKE ('% ' || token || ' %')
      )
      FROM unnest(string_to_array(allowlist_name, ' ')) AS token
      WHERE token <> ''
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_access_deal_closings()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND (
        public.person_key_matches_allowlist(p.tam_isim, 'bektas onal')
        OR public.person_key_matches_allowlist(p.tam_isim, 'cigdem yurtman')
      )
  );
$$;

GRANT EXECUTE ON FUNCTION public.normalize_person_key(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.person_key_matches_allowlist(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_deal_closings() TO authenticated;
