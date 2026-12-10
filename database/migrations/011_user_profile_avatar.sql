BEGIN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS avatar_data text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_avatar_data_length_check'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_avatar_data_length_check
      CHECK (avatar_data IS NULL OR char_length(avatar_data) <= 95000);
  END IF;
END;
$$;

COMMIT;
