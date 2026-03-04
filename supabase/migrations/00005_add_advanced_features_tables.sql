-- Crowd Management Tables
CREATE TABLE IF NOT EXISTS crowd_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_type TEXT NOT NULL CHECK (location_type IN ('event', 'venue', 'attraction')),
  location_id UUID NOT NULL,
  location_name TEXT NOT NULL,
  current_capacity INTEGER NOT NULL DEFAULT 0,
  max_capacity INTEGER NOT NULL,
  crowd_level TEXT NOT NULL CHECK (crowd_level IN ('low', 'moderate', 'high', 'full')),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_crowd_data_location ON crowd_data(location_type, location_id);
CREATE INDEX idx_crowd_data_timestamp ON crowd_data(timestamp DESC);

-- User Preferences for Attribute-Based Selling
CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  budget_range TEXT,
  preferred_activities TEXT[],
  travel_style TEXT,
  group_size INTEGER,
  accessibility_needs TEXT[],
  dietary_restrictions TEXT[],
  language_preferences TEXT[],
  interests TEXT[],
  past_bookings_count INTEGER DEFAULT 0,
  loyalty_tier TEXT DEFAULT 'standard' CHECK (loyalty_tier IN ('standard', 'silver', 'gold', 'platinum')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Agentic Booking Requests
CREATE TABLE IF NOT EXISTS booking_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL CHECK (request_type IN ('event', 'venue', 'tour_guide', 'package', 'equipment', 'transportation')),
  preferences JSONB NOT NULL,
  budget_min DECIMAL(10, 2),
  budget_max DECIMAL(10, 2),
  date_from DATE,
  date_to DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  ai_recommendations JSONB,
  selected_option_id UUID,
  booking_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_booking_requests_user ON booking_requests(user_id);
CREATE INDEX idx_booking_requests_status ON booking_requests(status);

-- Voice/Visual Guide Content
CREATE TABLE IF NOT EXISTS guide_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_type TEXT NOT NULL CHECK (location_type IN ('event', 'venue', 'attraction', 'route')),
  location_id UUID,
  location_name TEXT NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('audio', 'video', 'ar', 'text', 'image')),
  title TEXT NOT NULL,
  description TEXT,
  content_url TEXT,
  transcript TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  duration_seconds INTEGER,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  trigger_radius_meters INTEGER DEFAULT 50,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_guide_content_location ON guide_content(location_type, location_id);
CREATE INDEX idx_guide_content_language ON guide_content(language);

-- Dynamic Pricing Rules for Attribute-Based Selling
CREATE TABLE IF NOT EXISTS pricing_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_type TEXT NOT NULL CHECK (item_type IN ('event', 'venue', 'tour_guide', 'equipment', 'product', 'transportation')),
  item_id UUID,
  rule_name TEXT NOT NULL,
  base_price DECIMAL(10, 2) NOT NULL,
  loyalty_tier_multipliers JSONB DEFAULT '{"standard": 1.0, "silver": 0.95, "gold": 0.90, "platinum": 0.85}'::jsonb,
  group_size_discounts JSONB DEFAULT '{"1": 1.0, "2-4": 0.95, "5-10": 0.90, "11+": 0.85}'::jsonb,
  time_based_pricing JSONB,
  demand_multiplier DECIMAL(3, 2) DEFAULT 1.0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_pricing_rules_item ON pricing_rules(item_type, item_id);

-- Custom Packages for Attribute-Based Selling
CREATE TABLE IF NOT EXISTS custom_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  package_name TEXT NOT NULL,
  description TEXT,
  items JSONB NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  discount_percentage DECIMAL(5, 2) DEFAULT 0,
  final_price DECIMAL(10, 2) NOT NULL,
  valid_from DATE,
  valid_to DATE,
  is_booked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_custom_packages_user ON custom_packages(user_id);

-- Enable Row Level Security
ALTER TABLE crowd_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE guide_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_packages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for crowd_data (public read)
CREATE POLICY "Anyone can view crowd data"
  ON crowd_data FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage crowd data"
  ON crowd_data FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- RLS Policies for user_preferences
CREATE POLICY "Users can view own preferences"
  ON user_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences"
  ON user_preferences FOR ALL
  USING (auth.uid() = user_id);

-- RLS Policies for booking_requests
CREATE POLICY "Users can view own booking requests"
  ON booking_requests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create booking requests"
  ON booking_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own booking requests"
  ON booking_requests FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for guide_content (public read)
CREATE POLICY "Anyone can view active guide content"
  ON guide_content FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage guide content"
  ON guide_content FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- RLS Policies for pricing_rules (public read)
CREATE POLICY "Anyone can view active pricing rules"
  ON pricing_rules FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage pricing rules"
  ON pricing_rules FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- RLS Policies for custom_packages
CREATE POLICY "Users can view own packages"
  ON custom_packages FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can create packages"
  ON custom_packages FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own packages"
  ON custom_packages FOR UPDATE
  USING (auth.uid() = user_id);

-- Function to calculate dynamic price
CREATE OR REPLACE FUNCTION calculate_dynamic_price(
  p_item_type TEXT,
  p_item_id UUID,
  p_user_id UUID,
  p_group_size INTEGER DEFAULT 1
)
RETURNS DECIMAL(10, 2)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_base_price DECIMAL(10, 2);
  v_loyalty_tier TEXT;
  v_loyalty_multiplier DECIMAL(3, 2) := 1.0;
  v_group_multiplier DECIMAL(3, 2) := 1.0;
  v_demand_multiplier DECIMAL(3, 2) := 1.0;
  v_final_price DECIMAL(10, 2);
BEGIN
  -- Get base price from pricing_rules
  SELECT base_price, demand_multiplier
  INTO v_base_price, v_demand_multiplier
  FROM pricing_rules
  WHERE item_type = p_item_type
    AND item_id = p_item_id
    AND is_active = true
  LIMIT 1;

  -- If no pricing rule found, return NULL
  IF v_base_price IS NULL THEN
    RETURN NULL;
  END IF;

  -- Get user loyalty tier
  SELECT loyalty_tier INTO v_loyalty_tier
  FROM user_preferences
  WHERE user_id = p_user_id;

  -- Apply loyalty multiplier
  IF v_loyalty_tier = 'silver' THEN
    v_loyalty_multiplier := 0.95;
  ELSIF v_loyalty_tier = 'gold' THEN
    v_loyalty_multiplier := 0.90;
  ELSIF v_loyalty_tier = 'platinum' THEN
    v_loyalty_multiplier := 0.85;
  END IF;

  -- Apply group size discount
  IF p_group_size >= 11 THEN
    v_group_multiplier := 0.85;
  ELSIF p_group_size >= 5 THEN
    v_group_multiplier := 0.90;
  ELSIF p_group_size >= 2 THEN
    v_group_multiplier := 0.95;
  END IF;

  -- Calculate final price
  v_final_price := v_base_price * v_loyalty_multiplier * v_group_multiplier * v_demand_multiplier;

  RETURN ROUND(v_final_price, 2);
END;
$$;

-- Function to update crowd level
CREATE OR REPLACE FUNCTION update_crowd_level()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_percentage DECIMAL(5, 2);
BEGIN
  v_percentage := (NEW.current_capacity::DECIMAL / NEW.max_capacity::DECIMAL) * 100;

  IF v_percentage >= 90 THEN
    NEW.crowd_level := 'full';
  ELSIF v_percentage >= 70 THEN
    NEW.crowd_level := 'high';
  ELSIF v_percentage >= 40 THEN
    NEW.crowd_level := 'moderate';
  ELSE
    NEW.crowd_level := 'low';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER set_crowd_level
  BEFORE INSERT OR UPDATE ON crowd_data
  FOR EACH ROW
  EXECUTE FUNCTION update_crowd_level();

-- Enable Realtime for crowd_data
ALTER PUBLICATION supabase_realtime ADD TABLE crowd_data;