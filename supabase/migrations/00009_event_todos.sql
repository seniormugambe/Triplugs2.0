-- Create event_todos table for task management
CREATE TABLE IF NOT EXISTS event_todos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT DEFAULT 'medium', -- 'low', 'medium', 'high'
  status TEXT DEFAULT 'pending', -- 'pending', 'in_progress', 'completed'
  due_date TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_event_todos_event_id ON event_todos(event_id);
CREATE INDEX idx_event_todos_user_id ON event_todos(user_id);
CREATE INDEX idx_event_todos_status ON event_todos(status);
CREATE INDEX idx_event_todos_priority ON event_todos(priority);
CREATE INDEX idx_event_todos_due_date ON event_todos(due_date);

-- RLS Policies for event_todos
ALTER TABLE event_todos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view todos for events they have access to"
  ON event_todos FOR SELECT
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_todos.event_id
    )
  );

CREATE POLICY "Users can create their own todos"
  ON event_todos FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own todos"
  ON event_todos FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own todos"
  ON event_todos FOR DELETE
  USING (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_event_todos_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER event_todos_updated_at
  BEFORE UPDATE ON event_todos
  FOR EACH ROW
  EXECUTE FUNCTION update_event_todos_updated_at();

-- Function to get todo statistics for an event
CREATE OR REPLACE FUNCTION get_event_todo_stats(p_event_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_total INTEGER;
  v_completed INTEGER;
  v_pending INTEGER;
  v_high_priority INTEGER;
  v_overdue INTEGER;
BEGIN
  SELECT 
    COUNT(*),
    COUNT(*) FILTER (WHERE status = 'completed'),
    COUNT(*) FILTER (WHERE status != 'completed'),
    COUNT(*) FILTER (WHERE priority = 'high' AND status != 'completed'),
    COUNT(*) FILTER (WHERE due_date < now() AND status != 'completed')
  INTO v_total, v_completed, v_pending, v_high_priority, v_overdue
  FROM event_todos
  WHERE event_id = p_event_id;
  
  RETURN jsonb_build_object(
    'total', v_total,
    'completed', v_completed,
    'pending', v_pending,
    'high_priority', v_high_priority,
    'overdue', v_overdue,
    'completion_rate', CASE WHEN v_total > 0 THEN (v_completed::DECIMAL / v_total * 100) ELSE 0 END
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;