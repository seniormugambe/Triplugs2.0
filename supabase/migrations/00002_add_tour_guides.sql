-- Add tour_guide to user_role enum
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'tour_guide';

-- Create tour_guides table
CREATE TABLE IF NOT EXISTS public.tour_guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  bio text,
  specialties text[] DEFAULT '{}',
  languages text[] DEFAULT '{}',
  hourly_rate numeric(10,2) NOT NULL,
  daily_rate numeric(10,2),
  experience_years integer DEFAULT 0,
  certifications text[] DEFAULT '{}',
  availability_status text DEFAULT 'available' CHECK (availability_status IN ('available', 'busy', 'unavailable')),
  rating numeric(3,2) DEFAULT 0,
  total_reviews integer DEFAULT 0,
  total_tours integer DEFAULT 0,
  image_url text,
  location text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

-- Create tour_guide_bookings table
CREATE TABLE IF NOT EXISTS public.tour_guide_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_guide_id uuid REFERENCES public.tour_guides(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  booking_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  duration_hours numeric(4,2) NOT NULL,
  total_amount numeric(10,2) NOT NULL,
  status booking_status DEFAULT 'pending'::booking_status,
  special_requests text,
  meeting_point text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_tour_guides_user_id ON public.tour_guides(user_id);
CREATE INDEX IF NOT EXISTS idx_tour_guides_rating ON public.tour_guides(rating DESC);
CREATE INDEX IF NOT EXISTS idx_tour_guides_availability ON public.tour_guides(availability_status);
CREATE INDEX IF NOT EXISTS idx_tour_guide_bookings_guide_id ON public.tour_guide_bookings(tour_guide_id);
CREATE INDEX IF NOT EXISTS idx_tour_guide_bookings_user_id ON public.tour_guide_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_tour_guide_bookings_date ON public.tour_guide_bookings(booking_date);

-- Enable RLS
ALTER TABLE public.tour_guides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tour_guide_bookings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for tour_guides
CREATE POLICY "Anyone can view tour guides"
  ON public.tour_guides FOR SELECT
  USING (true);

CREATE POLICY "Tour guides can update own profile"
  ON public.tour_guides FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create tour guide profile"
  ON public.tour_guides FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins have full access to tour guides"
  ON public.tour_guides FOR ALL
  USING (is_admin(auth.uid()));

-- RLS Policies for tour_guide_bookings
CREATE POLICY "Users can view own tour guide bookings"
  ON public.tour_guide_bookings FOR SELECT
  USING (auth.uid() = user_id OR auth.uid() IN (SELECT user_id FROM tour_guides WHERE id = tour_guide_id));

CREATE POLICY "Users can create tour guide bookings"
  ON public.tour_guide_bookings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bookings"
  ON public.tour_guide_bookings FOR UPDATE
  USING (auth.uid() = user_id OR auth.uid() IN (SELECT user_id FROM tour_guides WHERE id = tour_guide_id));

CREATE POLICY "Admins have full access to tour guide bookings"
  ON public.tour_guide_bookings FOR ALL
  USING (is_admin(auth.uid()));