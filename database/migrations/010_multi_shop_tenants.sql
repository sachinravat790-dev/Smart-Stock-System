BEGIN;

CREATE TABLE IF NOT EXISTS public.shops (
  shop_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_name text NOT NULL CHECK (
    char_length(trim(shop_name)) BETWEEN 1 AND 160
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.shops (shop_id, shop_name)
VALUES ('3b96ba7e-44a7-4a43-92a8-88c125c765aa', 'Existing SmartStock Shop')
ON CONFLICT (shop_id) DO NOTHING;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;
ALTER TABLE public.receiving_history
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;
ALTER TABLE public.product_locations
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;
ALTER TABLE public.location_history
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;
ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;
ALTER TABLE public.sale_items
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;
ALTER TABLE public.stock_audits
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;
ALTER TABLE public.payment_reconciliations
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;
ALTER TABLE public.staff_activities
  ADD COLUMN IF NOT EXISTS shop_id uuid NOT NULL
  DEFAULT '3b96ba7e-44a7-4a43-92a8-88c125c765aa'
  REFERENCES public.shops(shop_id) ON DELETE RESTRICT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_id_shop_id_key'
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_id_shop_id_key UNIQUE (id, shop_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_id_shop_id_key'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_id_shop_id_key UNIQUE (product_id, shop_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sales_id_shop_id_key'
  ) THEN
    ALTER TABLE public.sales
      ADD CONSTRAINT sales_id_shop_id_key UNIQUE (sale_id, shop_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sales_sold_by_shop_fkey'
  ) THEN
    ALTER TABLE public.sales
      ADD CONSTRAINT sales_sold_by_shop_fkey
      FOREIGN KEY (sold_by, shop_id)
      REFERENCES public.users (id, shop_id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'receiving_product_shop_fkey'
  ) THEN
    ALTER TABLE public.receiving_history
      ADD CONSTRAINT receiving_product_shop_fkey
      FOREIGN KEY (product_id, shop_id)
      REFERENCES public.products (product_id, shop_id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'receiving_user_shop_fkey'
  ) THEN
    ALTER TABLE public.receiving_history
      ADD CONSTRAINT receiving_user_shop_fkey
      FOREIGN KEY (received_by, shop_id)
      REFERENCES public.users (id, shop_id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'product_locations_product_shop_fkey'
  ) THEN
    ALTER TABLE public.product_locations
      ADD CONSTRAINT product_locations_product_shop_fkey
      FOREIGN KEY (product_id, shop_id)
      REFERENCES public.products (product_id, shop_id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'location_history_product_shop_fkey'
  ) THEN
    ALTER TABLE public.location_history
      ADD CONSTRAINT location_history_product_shop_fkey
      FOREIGN KEY (product_id, shop_id)
      REFERENCES public.products (product_id, shop_id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'location_history_user_shop_fkey'
  ) THEN
    ALTER TABLE public.location_history
      ADD CONSTRAINT location_history_user_shop_fkey
      FOREIGN KEY (changed_by, shop_id)
      REFERENCES public.users (id, shop_id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sale_items_sale_shop_fkey'
  ) THEN
    ALTER TABLE public.sale_items
      ADD CONSTRAINT sale_items_sale_shop_fkey
      FOREIGN KEY (sale_id, shop_id)
      REFERENCES public.sales (sale_id, shop_id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sale_items_product_shop_fkey'
  ) THEN
    ALTER TABLE public.sale_items
      ADD CONSTRAINT sale_items_product_shop_fkey
      FOREIGN KEY (product_id, shop_id)
      REFERENCES public.products (product_id, shop_id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'stock_audits_product_shop_fkey'
  ) THEN
    ALTER TABLE public.stock_audits
      ADD CONSTRAINT stock_audits_product_shop_fkey
      FOREIGN KEY (product_id, shop_id)
      REFERENCES public.products (product_id, shop_id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'stock_audits_user_shop_fkey'
  ) THEN
    ALTER TABLE public.stock_audits
      ADD CONSTRAINT stock_audits_user_shop_fkey
      FOREIGN KEY (audited_by, shop_id)
      REFERENCES public.users (id, shop_id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'payment_reconciliations_user_shop_fkey'
  ) THEN
    ALTER TABLE public.payment_reconciliations
      ADD CONSTRAINT payment_reconciliations_user_shop_fkey
      FOREIGN KEY (reconciled_by, shop_id)
      REFERENCES public.users (id, shop_id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'staff_activities_user_shop_fkey'
  ) THEN
    ALTER TABLE public.staff_activities
      ADD CONSTRAINT staff_activities_user_shop_fkey
      FOREIGN KEY (user_id, shop_id)
      REFERENCES public.users (id, shop_id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'staff_activities_product_shop_fkey'
  ) THEN
    ALTER TABLE public.staff_activities
      ADD CONSTRAINT staff_activities_product_shop_fkey
      FOREIGN KEY (product_id, shop_id)
      REFERENCES public.products (product_id, shop_id) ON DELETE SET NULL (product_id);
  END IF;
END
$$;

ALTER TABLE public.staff_activities
  DROP CONSTRAINT IF EXISTS staff_activities_product_id_fkey;

DROP INDEX IF EXISTS public.products_barcode_unique;
CREATE UNIQUE INDEX IF NOT EXISTS products_shop_barcode_unique
  ON public.products (shop_id, barcode)
  WHERE barcode IS NOT NULL;

ALTER TABLE public.payment_reconciliations
  DROP CONSTRAINT IF EXISTS payment_reconciliations_period_method_unique;
CREATE UNIQUE INDEX IF NOT EXISTS payment_reconciliations_shop_period_method_unique
  ON public.payment_reconciliations (
    shop_id, period_start, period_end, payment_method
  );

CREATE INDEX IF NOT EXISTS users_shop_role_name_idx
  ON public.users (shop_id, role, name);
CREATE INDEX IF NOT EXISTS products_shop_name_idx
  ON public.products (shop_id, product_name);
CREATE INDEX IF NOT EXISTS receiving_history_shop_received_idx
  ON public.receiving_history (shop_id, received_at DESC);
CREATE INDEX IF NOT EXISTS product_locations_shop_product_idx
  ON public.product_locations (shop_id, product_id);
CREATE INDEX IF NOT EXISTS location_history_shop_product_changed_idx
  ON public.location_history (shop_id, product_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS sales_shop_sold_at_idx
  ON public.sales (shop_id, sold_at DESC);
CREATE INDEX IF NOT EXISTS sale_items_shop_sale_idx
  ON public.sale_items (shop_id, sale_id);
CREATE INDEX IF NOT EXISTS stock_audits_shop_audited_at_idx
  ON public.stock_audits (shop_id, audited_at DESC);
CREATE INDEX IF NOT EXISTS payment_reconciliations_shop_period_idx
  ON public.payment_reconciliations (shop_id, period_start DESC, period_end DESC);
CREATE INDEX IF NOT EXISTS staff_activities_shop_created_idx
  ON public.staff_activities (shop_id, created_at DESC, activity_id DESC);

ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shops FROM anon, authenticated;

COMMIT;
