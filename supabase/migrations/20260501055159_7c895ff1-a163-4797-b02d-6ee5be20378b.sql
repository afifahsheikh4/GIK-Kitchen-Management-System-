
CREATE TABLE public.students (
  reg_no TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  floor TEXT NOT NULL,
  deposit_amount INTEGER NOT NULL DEFAULT 500,
  penalty_strikes INTEGER NOT NULL DEFAULT 0,
  ban_until_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reg_no TEXT NOT NULL REFERENCES public.students(reg_no) ON DELETE CASCADE,
  slot_start_time TIMESTAMPTZ NOT NULL,
  slot_end_time TIMESTAMPTZ NOT NULL,
  slot_duration INTEGER NOT NULL,
  check_in_time TIMESTAMPTZ,
  check_out_time TIMESTAMPTZ,
  actual_minutes INTEGER,
  photo_url TEXT,
  is_cleaned BOOLEAN NOT NULL DEFAULT false,
  no_show BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_bookings_start ON public.bookings(slot_start_time);
CREATE INDEX idx_bookings_reg ON public.bookings(reg_no);

CREATE TABLE public.bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reg_no TEXT NOT NULL REFERENCES public.students(reg_no) ON DELETE CASCADE,
  month TEXT NOT NULL,
  total_minutes INTEGER NOT NULL DEFAULT 0,
  gas_charge INTEGER NOT NULL DEFAULT 0,
  cleaning_charge INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL DEFAULT 0,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(reg_no, month)
);

CREATE TABLE public.admin_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  gas_rate INTEGER NOT NULL DEFAULT 10,
  cleaning_charge INTEGER NOT NULL DEFAULT 200,
  one_time_cost_remaining INTEGER NOT NULL DEFAULT 1000000,
  recovery_target_years NUMERIC NOT NULL DEFAULT 1.5,
  total_recovered INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT single_row CHECK (id = 1)
);

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read students" ON public.students FOR SELECT USING (true);
CREATE POLICY "public write students" ON public.students FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public read bookings" ON public.bookings FOR SELECT USING (true);
CREATE POLICY "public write bookings" ON public.bookings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public read bills" ON public.bills FOR SELECT USING (true);
CREATE POLICY "public write bills" ON public.bills FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public read settings" ON public.admin_settings FOR SELECT USING (true);
CREATE POLICY "public write settings" ON public.admin_settings FOR ALL USING (true) WITH CHECK (true);

INSERT INTO public.students (reg_no, name, floor) VALUES
  ('2025066', 'Afifah Sheikh', 'Ground'),
  ('2025876', 'Wania Khalid', 'Third'),
  ('2025378', 'Manaal Zeb', 'First'),
  ('2025122', 'Alina Mohyuddin', 'Second'),
  ('2025744', 'Ruman Zafar', 'Third');

INSERT INTO public.admin_settings (id) VALUES (1);

INSERT INTO storage.buckets (id, name, public) VALUES ('cleanup-photos', 'cleanup-photos', true);

CREATE POLICY "public upload photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'cleanup-photos');
CREATE POLICY "public read photos" ON storage.objects FOR SELECT USING (bucket_id = 'cleanup-photos');
