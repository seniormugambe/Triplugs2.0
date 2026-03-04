-- Create expenses table for tracking spending
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  category TEXT NOT NULL, -- 'accommodation', 'food', 'transport', 'activities', 'shopping', 'other'
  description TEXT,
  location TEXT,
  location_lat DECIMAL(10, 8),
  location_lon DECIMAL(11, 8),
  expense_date TIMESTAMPTZ DEFAULT now(),
  payment_method TEXT, -- 'cash', 'card', 'mobile', 'other'
  receipt_url TEXT,
  is_shared BOOLEAN DEFAULT false,
  split_group_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_expenses_user_id ON expenses(user_id);
CREATE INDEX idx_expenses_category ON expenses(category);
CREATE INDEX idx_expenses_date ON expenses(expense_date DESC);
CREATE INDEX idx_expenses_split_group ON expenses(split_group_id);

-- Create budgets table for budget planning
CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  total_budget DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  category_limits JSONB, -- {"accommodation": 500, "food": 300, etc.}
  alert_threshold DECIMAL(3, 2) DEFAULT 0.80, -- Alert at 80% spent
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_budgets_user_id ON budgets(user_id);
CREATE INDEX idx_budgets_active ON budgets(is_active);
CREATE INDEX idx_budgets_dates ON budgets(start_date, end_date);

-- Create bill_splits table for group expense sharing
CREATE TABLE IF NOT EXISTS bill_splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  split_group_id UUID NOT NULL,
  participant_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  participant_name TEXT NOT NULL,
  participant_email TEXT,
  share_amount DECIMAL(10, 2) NOT NULL,
  is_paid BOOLEAN DEFAULT false,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_bill_splits_expense ON bill_splits(expense_id);
CREATE INDEX idx_bill_splits_group ON bill_splits(split_group_id);
CREATE INDEX idx_bill_splits_participant ON bill_splits(participant_user_id);

-- Create emergency_contacts table
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relationship TEXT,
  phone_number TEXT NOT NULL,
  email TEXT,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_emergency_contacts_user ON emergency_contacts(user_id);

-- Create sos_alerts table for safety incidents
CREATE TABLE IF NOT EXISTS sos_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL, -- 'off_route', 'unusual_location', 'manual_sos', 'no_movement', 'rapid_movement'
  severity TEXT DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'
  location_lat DECIMAL(10, 8) NOT NULL,
  location_lon DECIMAL(11, 8) NOT NULL,
  location_name TEXT,
  detection_reason TEXT,
  ai_analysis JSONB,
  status TEXT DEFAULT 'active', -- 'active', 'acknowledged', 'resolved', 'false_alarm'
  user_notified BOOLEAN DEFAULT false,
  emergency_services_contacted BOOLEAN DEFAULT false,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_sos_alerts_user ON sos_alerts(user_id);
CREATE INDEX idx_sos_alerts_status ON sos_alerts(status);
CREATE INDEX idx_sos_alerts_severity ON sos_alerts(severity);
CREATE INDEX idx_sos_alerts_created ON sos_alerts(created_at DESC);

-- Create safe_zones table for expected travel areas
CREATE TABLE IF NOT EXISTS safe_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  zone_name TEXT NOT NULL,
  center_lat DECIMAL(10, 8) NOT NULL,
  center_lon DECIMAL(11, 8) NOT NULL,
  radius_meters INTEGER DEFAULT 5000,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_safe_zones_user ON safe_zones(user_id);
CREATE INDEX idx_safe_zones_active ON safe_zones(is_active);

-- RLS Policies for expenses
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own expenses"
  ON expenses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own expenses"
  ON expenses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own expenses"
  ON expenses FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own expenses"
  ON expenses FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for budgets
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own budgets"
  ON budgets FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own budgets"
  ON budgets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own budgets"
  ON budgets FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own budgets"
  ON budgets FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for bill_splits
ALTER TABLE bill_splits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view splits for their expenses"
  ON bill_splits FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM expenses
      WHERE expenses.id = bill_splits.expense_id
      AND expenses.user_id = auth.uid()
    )
    OR participant_user_id = auth.uid()
  );

CREATE POLICY "Users can create splits for their expenses"
  ON bill_splits FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM expenses
      WHERE expenses.id = bill_splits.expense_id
      AND expenses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own split status"
  ON bill_splits FOR UPDATE
  USING (participant_user_id = auth.uid());

-- RLS Policies for emergency_contacts
ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own emergency contacts"
  ON emergency_contacts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for sos_alerts
ALTER TABLE sos_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own alerts"
  ON sos_alerts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own alerts"
  ON sos_alerts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own alerts"
  ON sos_alerts FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for safe_zones
ALTER TABLE safe_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own safe zones"
  ON safe_zones FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Function to calculate total expenses by category
CREATE OR REPLACE FUNCTION get_expense_summary(
  p_user_id UUID,
  p_start_date TIMESTAMPTZ,
  p_end_date TIMESTAMPTZ
)
RETURNS TABLE (
  category TEXT,
  total_amount DECIMAL,
  expense_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    e.category,
    SUM(e.amount) as total_amount,
    COUNT(e.id) as expense_count
  FROM expenses e
  WHERE 
    e.user_id = p_user_id
    AND e.expense_date BETWEEN p_start_date AND p_end_date
  GROUP BY e.category
  ORDER BY total_amount DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check budget status
CREATE OR REPLACE FUNCTION check_budget_status(p_budget_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_budget budgets;
  v_total_spent DECIMAL;
  v_percentage DECIMAL;
  v_result JSONB;
BEGIN
  SELECT * INTO v_budget FROM budgets WHERE id = p_budget_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Budget not found');
  END IF;
  
  SELECT COALESCE(SUM(amount), 0) INTO v_total_spent
  FROM expenses
  WHERE user_id = v_budget.user_id
    AND expense_date BETWEEN v_budget.start_date AND v_budget.end_date;
  
  v_percentage := (v_total_spent / v_budget.total_budget) * 100;
  
  v_result := jsonb_build_object(
    'budget_id', v_budget.id,
    'total_budget', v_budget.total_budget,
    'total_spent', v_total_spent,
    'remaining', v_budget.total_budget - v_total_spent,
    'percentage_used', v_percentage,
    'is_over_budget', v_total_spent > v_budget.total_budget,
    'alert_triggered', v_percentage >= (v_budget.alert_threshold * 100)
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;