-- PostgreSQL design only. IDs assigned by the service.
CREATE TABLE runs (
 id uuid PRIMARY KEY, owner_id uuid NOT NULL, status text NOT NULL,
 budget_halala bigint CHECK (budget_halala >= 0), city text,
 deadline_exclusive timestamptz, retry_count smallint NOT NULL DEFAULT 0 CHECK (retry_count BETWEEN 0 AND 2),
 trace_id text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE offers (
 run_id uuid REFERENCES runs, id uuid, merchant text NOT NULL, model text NOT NULL,
 source_url text NOT NULL, checked_at timestamptz NOT NULL, in_stock boolean,
 price_halala bigint NOT NULL CHECK(price_halala>0), PRIMARY KEY(run_id,id)
);
CREATE TABLE baskets (
 run_id uuid REFERENCES runs, id uuid, verdict text NOT NULL DEFAULT 'pending',
 PRIMARY KEY(run_id,id)
);
CREATE TABLE shipments (
 run_id uuid, basket_id uuid, id uuid, merchant text NOT NULL,
 shipping_halala bigint CHECK(shipping_halala>=0), extra_fees_halala bigint CHECK(extra_fees_halala>=0),
 latest_arrival timestamptz, evidence_url text, checked_at timestamptz,
 PRIMARY KEY(run_id,basket_id,id), FOREIGN KEY(run_id,basket_id) REFERENCES baskets
);
CREATE TABLE items (
 run_id uuid, basket_id uuid, shipment_id uuid, offer_id uuid, quantity integer NOT NULL CHECK(quantity>0),
 PRIMARY KEY(run_id,basket_id,shipment_id,offer_id),
 FOREIGN KEY(run_id,basket_id,shipment_id) REFERENCES shipments,
 FOREIGN KEY(run_id,offer_id) REFERENCES offers
);
CREATE TABLE events (
 run_id uuid REFERENCES runs, seq bigint, kind text NOT NULL, agent text,
 at_time timestamptz NOT NULL DEFAULT now(), duration_ms bigint,
 input_tokens integer, output_tokens integer, model_usd numeric(14,8), search_usd numeric(14,8),
 PRIMARY KEY(run_id,seq)
);
ALTER TABLE shipments ADD COLUMN destination_city text;
ALTER TABLE baskets ADD COLUMN compatibility text CHECK (compatibility IN ('verified','conflict','unknown','independent'));
ALTER TABLE runs ADD COLUMN mode text NOT NULL CHECK(mode IN ('fixture','live'));
