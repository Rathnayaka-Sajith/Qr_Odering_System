BEGIN;
ALTER TABLE public."Bill" ADD COLUMN IF NOT EXISTS "PaidAt" timestamptz;

CREATE OR REPLACE FUNCTION public.set_bill_paid_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW."PaymentStatus" = 'PAID' THEN
    IF TG_OP = 'INSERT' OR OLD."PaymentStatus" IS DISTINCT FROM NEW."PaymentStatus" THEN
      NEW."PaidAt" := COALESCE(NEW."PaidAt", CURRENT_TIMESTAMP);
    END IF;
  ELSE
    NEW."PaidAt" := NULL;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER bill_set_paid_at
BEFORE INSERT OR UPDATE OF "PaymentStatus" ON public."Bill"
FOR EACH ROW EXECUTE FUNCTION public.set_bill_paid_at();

CREATE INDEX IF NOT EXISTS idx_bill_paid_at ON public."Bill" ("PaidAt");

-- These legacy tables are accessed through the trusted backend. They may
-- be absent on new installations that only have the Q-Menu schema.
DO $$
DECLARE
  relation_name text;
BEGIN
  FOREACH relation_name IN ARRAY ARRAY['Branch', 'User', 'POSConnection', 'AuditLog', 'RestaurantTheme']
  LOOP
    IF to_regclass(format('public.%I', relation_name)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', relation_name);
      EXECUTE format('REVOKE ALL PRIVILEGES ON public.%I FROM PUBLIC, anon, authenticated', relation_name);
    END IF;
  END LOOP;
END;
$$;
COMMIT;
