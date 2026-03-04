-- Create venue_attributes table for granular feature tracking
CREATE TABLE IF NOT EXISTS venue_attributes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  attribute_type TEXT NOT NULL, -- 'floor_level', 'view_type', 'amenity', 'room_feature', 'technology', 'accessibility'
  attribute_name TEXT NOT NULL,
  attribute_value TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for fast attribute searching
CREATE INDEX idx_venue_attributes_venue_id ON venue_attributes(venue_id);
CREATE INDEX idx_venue_attributes_type ON venue_attributes(attribute_type);
CREATE INDEX idx_venue_attributes_name ON venue_attributes(attribute_name);

-- Create social_inspirations table for tracking user uploads
CREATE TABLE IF NOT EXISTS social_inspirations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  source_platform TEXT, -- 'tiktok', 'instagram', 'pinterest', 'other'
  identified_location TEXT,
  identified_location_lat DECIMAL(10, 8),
  identified_location_lon DECIMAL(11, 8),
  ai_analysis JSONB, -- Store AI vision analysis results
  generated_itinerary_id UUID,
  status TEXT DEFAULT 'processing', -- 'processing', 'completed', 'failed'
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_social_inspirations_user_id ON social_inspirations(user_id);
CREATE INDEX idx_social_inspirations_status ON social_inspirations(status);

-- Create custom_itineraries table for AI-generated itineraries
CREATE TABLE IF NOT EXISTS custom_itineraries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  inspiration_id UUID REFERENCES social_inspirations(id) ON DELETE SET NULL,
  itinerary_data JSONB NOT NULL, -- Array of activities, venues, events
  total_estimated_cost DECIMAL(10, 2),
  duration_days INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_custom_itineraries_user_id ON custom_itineraries(user_id);
CREATE INDEX idx_custom_itineraries_inspiration_id ON custom_itineraries(inspiration_id);

-- RLS Policies for venue_attributes
ALTER TABLE venue_attributes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view venue attributes"
  ON venue_attributes FOR SELECT
  USING (true);

CREATE POLICY "Venue owners can manage their attributes"
  ON venue_attributes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM venues
      WHERE venues.id = venue_attributes.venue_id
      AND venues.owner_id = auth.uid()
    )
  );

-- RLS Policies for social_inspirations
ALTER TABLE social_inspirations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own inspirations"
  ON social_inspirations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own inspirations"
  ON social_inspirations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own inspirations"
  ON social_inspirations FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for custom_itineraries
ALTER TABLE custom_itineraries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own itineraries"
  ON custom_itineraries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own itineraries"
  ON custom_itineraries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own itineraries"
  ON custom_itineraries FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own itineraries"
  ON custom_itineraries FOR DELETE
  USING (auth.uid() = user_id);

-- Function to search venues by attributes
CREATE OR REPLACE FUNCTION search_venues_by_attributes(
  p_attributes JSONB,
  p_location TEXT DEFAULT NULL,
  p_min_price DECIMAL DEFAULT 0,
  p_max_price DECIMAL DEFAULT 10000
)
RETURNS TABLE (
  venue_id UUID,
  venue_name TEXT,
  venue_location TEXT,
  price_per_night DECIMAL,
  match_score INTEGER,
  matched_attributes JSONB
) AS $$
BEGIN
  RETURN QUERY
  WITH attribute_matches AS (
    SELECT 
      va.venue_id,
      COUNT(DISTINCT va.id) as match_count,
      jsonb_agg(
        jsonb_build_object(
          'type', va.attribute_type,
          'name', va.attribute_name,
          'value', va.attribute_value
        )
      ) as matched_attrs
    FROM venue_attributes va
    WHERE 
      -- Match any of the requested attributes
      EXISTS (
        SELECT 1 FROM jsonb_array_elements(p_attributes) AS attr
        WHERE 
          va.attribute_type = (attr->>'type')::TEXT
          AND va.attribute_name = (attr->>'name')::TEXT
      )
    GROUP BY va.venue_id
  )
  SELECT 
    v.id,
    v.name,
    v.location,
    v.price_per_night,
    am.match_count::INTEGER,
    am.matched_attrs
  FROM venues v
  INNER JOIN attribute_matches am ON v.id = am.venue_id
  WHERE 
    v.price_per_night BETWEEN p_min_price AND p_max_price
    AND (p_location IS NULL OR v.location ILIKE '%' || p_location || '%')
  ORDER BY am.match_count DESC, v.price_per_night ASC
  LIMIT 50;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert sample venue attributes for existing venues
INSERT INTO venue_attributes (venue_id, attribute_type, attribute_name, attribute_value)
SELECT 
  v.id,
  'floor_level',
  'floor_range',
  CASE 
    WHEN random() < 0.3 THEN 'ground_to_5'
    WHEN random() < 0.6 THEN '6_to_10'
    ELSE 'above_10'
  END
FROM venues v
WHERE NOT EXISTS (SELECT 1 FROM venue_attributes WHERE venue_id = v.id);

INSERT INTO venue_attributes (venue_id, attribute_type, attribute_name, attribute_value)
SELECT 
  v.id,
  'view_type',
  'view',
  CASE 
    WHEN random() < 0.25 THEN 'ocean_view'
    WHEN random() < 0.5 THEN 'mountain_view'
    WHEN random() < 0.75 THEN 'city_view'
    ELSE 'garden_view'
  END
FROM venues v;

INSERT INTO venue_attributes (venue_id, attribute_type, attribute_name, attribute_value)
SELECT v.id, 'amenity', 'workspace', 'desk_and_chair'
FROM venues v
WHERE random() < 0.7;

INSERT INTO venue_attributes (venue_id, attribute_type, attribute_name, attribute_value)
SELECT v.id, 'amenity', 'balcony', 'private_balcony'
FROM venues v
WHERE random() < 0.5;

INSERT INTO venue_attributes (venue_id, attribute_type, attribute_name, attribute_value)
SELECT v.id, 'technology', 'wifi', 'high_speed_wifi'
FROM venues v
WHERE random() < 0.9;

INSERT INTO venue_attributes (venue_id, attribute_type, attribute_name, attribute_value)
SELECT v.id, 'room_feature', 'bed_type', 
  CASE 
    WHEN random() < 0.5 THEN 'king_bed'
    ELSE 'twin_beds'
  END
FROM venues v;