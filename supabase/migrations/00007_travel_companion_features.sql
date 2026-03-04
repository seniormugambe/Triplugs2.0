-- Create smart_lens_scans table for visual discovery history
CREATE TABLE IF NOT EXISTS smart_lens_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  scan_type TEXT NOT NULL, -- 'landmark', 'menu', 'allergen', 'general'
  analysis_result JSONB NOT NULL,
  location_lat DECIMAL(10, 8),
  location_lon DECIMAL(11, 8),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_smart_lens_user_id ON smart_lens_scans(user_id);
CREATE INDEX idx_smart_lens_type ON smart_lens_scans(scan_type);
CREATE INDEX idx_smart_lens_created ON smart_lens_scans(created_at DESC);

-- Create voice_conversations table for voice assistant history
CREATE TABLE IF NOT EXISTS voice_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  audio_url TEXT,
  transcribed_text TEXT NOT NULL,
  response_text TEXT NOT NULL,
  response_audio_url TEXT,
  conversation_context JSONB, -- Store conversation history
  location_lat DECIMAL(10, 8),
  location_lon DECIMAL(11, 8),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_voice_conv_user_id ON voice_conversations(user_id);
CREATE INDEX idx_voice_conv_created ON voice_conversations(created_at DESC);

-- Create travel_disruptions table for monitoring
CREATE TABLE IF NOT EXISTS travel_disruptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  disruption_type TEXT NOT NULL, -- 'flight_delay', 'cancellation', 'weather', 'venue_closed'
  affected_item_type TEXT NOT NULL, -- 'event', 'venue', 'transportation', 'booking'
  affected_item_id UUID,
  original_details JSONB NOT NULL,
  suggested_alternatives JSONB,
  status TEXT DEFAULT 'detected', -- 'detected', 'notified', 'resolved', 'ignored'
  severity TEXT DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'
  detected_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  user_notified BOOLEAN DEFAULT false
);

CREATE INDEX idx_disruptions_user_id ON travel_disruptions(user_id);
CREATE INDEX idx_disruptions_status ON travel_disruptions(status);
CREATE INDEX idx_disruptions_severity ON travel_disruptions(severity);

-- RLS Policies for smart_lens_scans
ALTER TABLE smart_lens_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own scans"
  ON smart_lens_scans FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own scans"
  ON smart_lens_scans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own scans"
  ON smart_lens_scans FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for voice_conversations
ALTER TABLE voice_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own conversations"
  ON voice_conversations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own conversations"
  ON voice_conversations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own conversations"
  ON voice_conversations FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for travel_disruptions
ALTER TABLE travel_disruptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own disruptions"
  ON travel_disruptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own disruptions"
  ON travel_disruptions FOR UPDATE
  USING (auth.uid() = user_id);

-- Create storage bucket for smart lens images
INSERT INTO storage.buckets (id, name, public)
VALUES ('smart_lens_images', 'smart_lens_images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for smart_lens_images
DROP POLICY IF EXISTS "Anyone can view smart lens images" ON storage.objects;
CREATE POLICY "Anyone can view smart lens images"
ON storage.objects FOR SELECT
USING (bucket_id = 'smart_lens_images');

DROP POLICY IF EXISTS "Users can upload smart lens images" ON storage.objects;
CREATE POLICY "Users can upload smart lens images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'smart_lens_images'
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Create storage bucket for voice recordings
INSERT INTO storage.buckets (id, name, public)
VALUES ('voice_recordings', 'voice_recordings', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for voice_recordings
DROP POLICY IF EXISTS "Users can view their own recordings" ON storage.objects;
CREATE POLICY "Users can view their own recordings"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'voice_recordings'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Users can upload their own recordings" ON storage.objects;
CREATE POLICY "Users can upload their own recordings"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'voice_recordings'
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = auth.uid()::text
);