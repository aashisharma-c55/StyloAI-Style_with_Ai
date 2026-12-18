
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS username TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_unique
ON public.profiles (LOWER(username))
WHERE username IS NOT NULL;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_username_format
CHECK (
  username IS NULL OR
  username ~ '^[a-zA-Z0-9_]{3,20}$'
);
