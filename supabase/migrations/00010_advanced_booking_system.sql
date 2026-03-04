-- Advanced Booking System with Transportation and Equipment

-- Main bookings table (comprehensive)
CREATE TABLE IF NOT EXISTS event_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  booking_number TEXT UNIQUE NOT NULL,
  
  -- Event details
  ticket_quantity INTEGER NOT NULL DEFAULT 1,
  ticket_price DECIMAL(10, 2) NOT NULL,
  
  -- Dates
  booking_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  event_start_date TIMESTAMPTZ NOT NULL,
  event_end_date TIMESTAMPTZ NOT NULL,
  
  -- Pricing
  subtotal DECIMAL(10, 2) NOT NULL,
  transportation_total DECIMAL(10, 2) DEFAULT 0,
  equipment_total DECIMAL(10, 2) DEFAULT 0,
  tax DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) NOT NULL,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded', 'failed')),
  
  -- Additional info
  notes TEXT,
  special_requests TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Booking transportation (many-to-many with bookings and transportation)
CREATE TABLE IF NOT EXISTS booking_transportation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES event_bookings(id) ON DELETE CASCADE,
  transportation_id UUID NOT NULL REFERENCES transportation(id) ON DELETE CASCADE,
  
  -- Details
  pickup_location TEXT NOT NULL,
  dropoff_location TEXT NOT NULL,
  pickup_date TIMESTAMPTZ NOT NULL,
  return_date TIMESTAMPTZ,
  
  -- Passengers
  passenger_count INTEGER NOT NULL DEFAULT 1,
  
  -- Pricing
  price_per_person DECIMAL(10, 2) NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Booking equipment (many-to-many with bookings and equipment)
CREATE TABLE IF NOT EXISTS booking_equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES event_bookings(id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  
  -- Rental details
  quantity INTEGER NOT NULL DEFAULT 1,
  rental_start_date TIMESTAMPTZ NOT NULL,
  rental_end_date TIMESTAMPTZ NOT NULL,
  rental_days INTEGER NOT NULL,
  
  -- Pricing
  price_per_day DECIMAL(10, 2) NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'returned', 'cancelled')),
  
  -- Condition tracking
  condition_at_pickup TEXT,
  condition_at_return TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_event_bookings_user ON event_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_event_bookings_event ON event_bookings(event_id);
CREATE INDEX IF NOT EXISTS idx_event_bookings_status ON event_bookings(status);
CREATE INDEX IF NOT EXISTS idx_event_bookings_booking_number ON event_bookings(booking_number);
CREATE INDEX IF NOT EXISTS idx_booking_transportation_booking ON booking_transportation(booking_id);
CREATE INDEX IF NOT EXISTS idx_booking_equipment_booking ON booking_equipment(booking_id);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_booking_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER event_bookings_updated_at
  BEFORE UPDATE ON event_bookings
  FOR EACH ROW
  EXECUTE FUNCTION update_booking_updated_at();

CREATE TRIGGER booking_transportation_updated_at
  BEFORE UPDATE ON booking_transportation
  FOR EACH ROW
  EXECUTE FUNCTION update_booking_updated_at();

CREATE TRIGGER booking_equipment_updated_at
  BEFORE UPDATE ON booking_equipment
  FOR EACH ROW
  EXECUTE FUNCTION update_booking_updated_at();

-- RLS Policies
ALTER TABLE event_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_transportation ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_equipment ENABLE ROW LEVEL SECURITY;

-- Users can view their own bookings
CREATE POLICY "Users can view own bookings"
  ON event_bookings FOR SELECT
  USING (auth.uid() = user_id);

-- Users can create their own bookings
CREATE POLICY "Users can create own bookings"
  ON event_bookings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own pending bookings
CREATE POLICY "Users can update own pending bookings"
  ON event_bookings FOR UPDATE
  USING (auth.uid() = user_id AND status = 'pending');

-- Users can view their booking transportation
CREATE POLICY "Users can view own booking transportation"
  ON booking_transportation FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_bookings
      WHERE event_bookings.id = booking_transportation.booking_id
      AND event_bookings.user_id = auth.uid()
    )
  );

-- Users can insert booking transportation
CREATE POLICY "Users can insert booking transportation"
  ON booking_transportation FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM event_bookings
      WHERE event_bookings.id = booking_transportation.booking_id
      AND event_bookings.user_id = auth.uid()
    )
  );

-- Users can view their booking equipment
CREATE POLICY "Users can view own booking equipment"
  ON booking_equipment FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM event_bookings
      WHERE event_bookings.id = booking_equipment.booking_id
      AND event_bookings.user_id = auth.uid()
    )
  );

-- Users can insert booking equipment
CREATE POLICY "Users can insert booking equipment"
  ON booking_equipment FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM event_bookings
      WHERE event_bookings.id = booking_equipment.booking_id
      AND event_bookings.user_id = auth.uid()
    )
  );

-- Function to generate unique booking number
CREATE OR REPLACE FUNCTION generate_booking_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
  exists_check BOOLEAN;
BEGIN
  LOOP
    new_number := 'BK' || TO_CHAR(NOW(), 'YYYYMMDD') || LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');
    
    SELECT EXISTS(SELECT 1 FROM event_bookings WHERE booking_number = new_number) INTO exists_check;
    
    IF NOT exists_check THEN
      RETURN new_number;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Function to get booking details with all items
CREATE OR REPLACE FUNCTION get_booking_details(p_booking_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'booking', row_to_json(eb.*),
    'event', row_to_json(e.*),
    'transportation', (
      SELECT json_agg(json_build_object(
        'booking_transport', row_to_json(bt.*),
        'transport', row_to_json(t.*)
      ))
      FROM booking_transportation bt
      JOIN transportation t ON t.id = bt.transportation_id
      WHERE bt.booking_id = p_booking_id
    ),
    'equipment', (
      SELECT json_agg(json_build_object(
        'booking_equipment', row_to_json(be.*),
        'equipment', row_to_json(eq.*)
      ))
      FROM booking_equipment be
      JOIN equipment eq ON eq.id = be.equipment_id
      WHERE be.booking_id = p_booking_id
    )
  ) INTO result
  FROM event_bookings eb
  JOIN events e ON e.id = eb.event_id
  WHERE eb.id = p_booking_id;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;