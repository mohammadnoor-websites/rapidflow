/*
# Create dispatch_requests table

1. New Tables
- `dispatch_requests` — emergency dispatch requests submitted from the public dispatch form:
  - `id` (uuid, primary key)
  - `name` (text, not null) — requester name
  - `phone` (text, not null) — callback phone number
  - `address` (text, not null) — service address
  - `emergency_type` (text, not null) — one of the allowed emergency types
  - `description` (text, not null) — what's happening
  - `water_running` (boolean, not null) — is water currently running
  - `status` (text, not null, default 'new') — dispatch pipeline status, server-managed
  - `created_at` (timestamptz, default now())
2. Security
- Enable RLS on `dispatch_requests`.
- Grant anon INSERT on the six user-supplied columns ONLY — `status`, `id`, `created_at` stay server-defaulted.
- Length CHECK constraints and an allowed list for `emergency_type` bound at the database level.
- INSERT-only policy for anon; no SELECT/UPDATE/DELETE for anon or authenticated (only service_role, which bypasses RLS, can read for dispatch management).
- Explicitly no grants for anon SELECT, so submitted data is never publicly readable.
*/

CREATE TABLE IF NOT EXISTS dispatch_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 7 AND 25),
  address text NOT NULL CHECK (char_length(address) BETWEEN 5 AND 200),
  emergency_type text NOT NULL CHECK (emergency_type IN ('burst_pipe','clogged_drain','no_hot_water','gas_leak','sewer_backup','flooding','other')),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 2000),
  water_running boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','dispatched','in_progress','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE dispatch_requests ENABLE ROW LEVEL SECURITY;

GRANT INSERT (name, phone, address, emergency_type, description, water_running) ON dispatch_requests TO anon;

DROP POLICY IF EXISTS "anon_can_submit_dispatch_requests" ON dispatch_requests;
CREATE POLICY "anon_can_submit_dispatch_requests"
ON dispatch_requests FOR INSERT
TO anon
WITH CHECK (true);
