import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Wallet, Plus, TrendingUp, TrendingDown, DollarSign, Calendar, 
  PieChart, Users, AlertTriangle, Sparkles, Loader2, Shield, Phone
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

export default function TravelAccountBookPage() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [activeBudget, setActiveBudget] = useState<any>(null);
  const [budgetAnalysis, setBudgetAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [sosStatus, setSosStatus] = useState<any>(null);
  const [emergencyInfo, setEmergencyInfo] = useState<any>(null);

  // Add Expense Dialog State
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [newExpense, setNewExpense] = useState({
    title: '',
    amount: '',
    category: 'food',
    description: '',
    payment_method: 'card'
  });

  // Create Budget Dialog State
  const [showCreateBudget, setShowCreateBudget] = useState(false);
  const [newBudget, setNewBudget] = useState({
    title: '',
    total_budget: '',
    start_date: '',
    end_date: '',
    currency: 'USD'
  });

  useEffect(() => {
    if (user) {
      loadExpenses();
      loadBudgets();
      checkLocationSafety();
    }
  }, [user]);

  const loadExpenses = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', user.id)
        .order('expense_date', { ascending: false })
        .limit(50);

      if (error) throw error;
      setExpenses(data || []);
    } catch (error) {
      console.error('Failed to load expenses:', error);
    }
  };

  const loadBudgets = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBudgets(data || []);
      
      if (data && data.length > 0) {
        const firstBudget: any = data[0];
        setActiveBudget(firstBudget);
        analyzeBudget(firstBudget.id);
      }
    } catch (error) {
      console.error('Failed to load budgets:', error);
    }
  };

  const analyzeBudget = async (budgetId: string) => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('budget-analyzer', {
        body: { userId: user.id, budgetId }
      });

      if (error) {
        const errorMsg = await error?.context?.text();
        throw new Error(errorMsg || error.message);
      }

      setBudgetAnalysis(data.result);
    } catch (error: any) {
      console.error('Budget analysis error:', error);
      toast.error('Failed to analyze budget');
    } finally {
      setLoading(false);
    }
  };

  const addExpense = async () => {
    if (!user || !newExpense.title || !newExpense.amount) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const { error } = await supabase
        .from('expenses')
        .insert([{
          user_id: user.id,
          title: newExpense.title,
          amount: parseFloat(newExpense.amount),
          category: newExpense.category,
          description: newExpense.description,
          payment_method: newExpense.payment_method,
          currency: 'USD'
        }] as any);

      if (error) throw error;

      toast.success('Expense added successfully');
      setShowAddExpense(false);
      setNewExpense({
        title: '',
        amount: '',
        category: 'food',
        description: '',
        payment_method: 'card'
      });
      loadExpenses();
      if (activeBudget) analyzeBudget(activeBudget.id);
    } catch (error: any) {
      console.error('Add expense error:', error);
      toast.error('Failed to add expense');
    }
  };

  const createBudget = async () => {
    if (!user || !newBudget.title || !newBudget.total_budget || !newBudget.start_date || !newBudget.end_date) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const { error } = await supabase
        .from('budgets')
        .insert([{
          user_id: user.id,
          title: newBudget.title,
          total_budget: parseFloat(newBudget.total_budget),
          start_date: newBudget.start_date,
          end_date: newBudget.end_date,
          currency: newBudget.currency,
          is_active: true
        }] as any);

      if (error) throw error;

      toast.success('Budget created successfully');
      setShowCreateBudget(false);
      setNewBudget({
        title: '',
        total_budget: '',
        start_date: '',
        end_date: '',
        currency: 'USD'
      });
      loadBudgets();
    } catch (error: any) {
      console.error('Create budget error:', error);
      toast.error('Failed to create budget');
    }
  };

  const checkLocationSafety = async () => {
    if (!user) return;

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      const { data, error } = await supabase.functions.invoke('sos-detector', {
        body: {
          userId: user.id,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          locationName: 'Current Location'
        }
      });

      if (error) throw error;
      setSosStatus(data);
    } catch (error) {
      console.error('Location safety check error:', error);
    }
  };

  const getEmergencyInfo = async () => {
    setLoading(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      const { data, error } = await supabase.functions.invoke('emergency-locator', {
        body: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }
      });

      if (error) throw error;
      setEmergencyInfo(data);
      toast.success('Emergency information retrieved');
    } catch (error: any) {
      console.error('Emergency info error:', error);
      toast.error('Failed to get emergency information');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { value: 'accommodation', label: 'Accommodation', icon: '🏨' },
    { value: 'food', label: 'Food & Dining', icon: '🍽️' },
    { value: 'transport', label: 'Transportation', icon: '🚗' },
    { value: 'activities', label: 'Activities', icon: '🎭' },
    { value: 'shopping', label: 'Shopping', icon: '🛍️' },
    { value: 'other', label: 'Other', icon: '📦' }
  ];

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      accommodation: 'bg-blue-500',
      food: 'bg-orange-500',
      transport: 'bg-green-500',
      activities: 'bg-purple-500',
      shopping: 'bg-pink-500',
      other: 'bg-gray-500'
    };
    return colors[category] || 'bg-gray-500';
  };

  return (
    <MainLayout>
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
            <Wallet className="h-10 w-10 text-primary" />
            Travel Account Book
          </h1>
          <p className="text-xl text-muted-foreground">
            AI-powered budget tracking, bill splitting, and safety monitoring
          </p>
        </div>

        <Tabs defaultValue="budget" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="budget">Budget Overview</TabsTrigger>
            <TabsTrigger value="expenses">Expenses</TabsTrigger>
            <TabsTrigger value="split">Bill Split</TabsTrigger>
            <TabsTrigger value="safety">Smart SOS</TabsTrigger>
          </TabsList>

          {/* Budget Overview Tab */}
          <TabsContent value="budget" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Budget Dashboard</h2>
              <Dialog open={showCreateBudget} onOpenChange={setShowCreateBudget}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Budget
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Budget</DialogTitle>
                    <DialogDescription>Set up a budget for your trip</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="budget-title">Budget Title</Label>
                      <Input
                        id="budget-title"
                        placeholder="e.g., Europe Trip 2026"
                        value={newBudget.title}
                        onChange={(e) => setNewBudget({ ...newBudget, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="total-budget">Total Budget ($)</Label>
                      <Input
                        id="total-budget"
                        type="number"
                        placeholder="2000"
                        value={newBudget.total_budget}
                        onChange={(e) => setNewBudget({ ...newBudget, total_budget: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="start-date">Start Date</Label>
                        <Input
                          id="start-date"
                          type="date"
                          value={newBudget.start_date}
                          onChange={(e) => setNewBudget({ ...newBudget, start_date: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="end-date">End Date</Label>
                        <Input
                          id="end-date"
                          type="date"
                          value={newBudget.end_date}
                          onChange={(e) => setNewBudget({ ...newBudget, end_date: e.target.value })}
                        />
                      </div>
                    </div>
                    <Button onClick={createBudget} className="w-full">
                      Create Budget
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {activeBudget && budgetAnalysis ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Total Budget</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold">${budgetAnalysis.budget.total.toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {activeBudget.title}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Spent</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-orange-500">
                      ${budgetAnalysis.budget.spent.toFixed(2)}
                    </p>
                    <Progress 
                      value={budgetAnalysis.budget.percentage_used} 
                      className="mt-2"
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      {budgetAnalysis.budget.percentage_used.toFixed(1)}% used
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Remaining</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-green-500">
                      ${budgetAnalysis.budget.remaining.toFixed(2)}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      ${budgetAnalysis.budget.daily_budget_remaining.toFixed(2)}/day for {budgetAnalysis.budget.days_remaining} days
                    </p>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <Wallet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-lg text-muted-foreground">
                    No active budget. Create one to start tracking!
                  </p>
                </CardContent>
              </Card>
            )}

            {budgetAnalysis?.ai_analysis && (
              <Card className="border-2 border-primary/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    AI Budget Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {budgetAnalysis.ai_analysis.analysis && (
                    <div>
                      <h4 className="font-semibold mb-2">Spending Pattern</h4>
                      <p className="text-sm text-muted-foreground">
                        {budgetAnalysis.ai_analysis.analysis}
                      </p>
                    </div>
                  )}
                  
                  {budgetAnalysis.ai_analysis.prediction && (
                    <div>
                      <h4 className="font-semibold mb-2">Budget Prediction</h4>
                      <p className="text-sm text-muted-foreground">
                        {budgetAnalysis.ai_analysis.prediction}
                      </p>
                      {budgetAnalysis.ai_analysis.over_budget_risk && (
                        <Badge variant="destructive" className="mt-2">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Over Budget Risk
                        </Badge>
                      )}
                    </div>
                  )}

                  {budgetAnalysis.ai_analysis.recommendations && (
                    <div>
                      <h4 className="font-semibold mb-2">Recommendations</h4>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {typeof budgetAnalysis.ai_analysis.recommendations === 'string' 
                          ? budgetAnalysis.ai_analysis.recommendations 
                          : JSON.stringify(budgetAnalysis.ai_analysis.recommendations)}
                      </p>
                    </div>
                  )}

                  {budgetAnalysis.ai_analysis.raw && (
                    <div>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {budgetAnalysis.ai_analysis.raw}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {budgetAnalysis?.category_spending && (
              <Card>
                <CardHeader>
                  <CardTitle>Spending by Category</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(budgetAnalysis.category_spending).map(([category, amount]: [string, any]) => {
                      const categoryInfo = categories.find(c => c.value === category);
                      return (
                        <div key={category} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${getCategoryColor(category)}`} />
                            <span className="text-sm">
                              {categoryInfo?.icon} {categoryInfo?.label || category}
                            </span>
                          </div>
                          <span className="font-semibold">${amount.toFixed(2)}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Expenses Tab */}
          <TabsContent value="expenses" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Expense Tracker</h2>
              <Dialog open={showAddExpense} onOpenChange={setShowAddExpense}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Expense
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Expense</DialogTitle>
                    <DialogDescription>Track your spending in real-time</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="expense-title">Title</Label>
                      <Input
                        id="expense-title"
                        placeholder="e.g., Lunch at restaurant"
                        value={newExpense.title}
                        onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="expense-amount">Amount ($)</Label>
                      <Input
                        id="expense-amount"
                        type="number"
                        step="0.01"
                        placeholder="25.50"
                        value={newExpense.amount}
                        onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="expense-category">Category</Label>
                      <Select
                        value={newExpense.category}
                        onValueChange={(value) => setNewExpense({ ...newExpense, category: value })}
                      >
                        <SelectTrigger id="expense-category">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.icon} {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="expense-payment">Payment Method</Label>
                      <Select
                        value={newExpense.payment_method}
                        onValueChange={(value) => setNewExpense({ ...newExpense, payment_method: value })}
                      >
                        <SelectTrigger id="expense-payment">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cash">💵 Cash</SelectItem>
                          <SelectItem value="card">💳 Card</SelectItem>
                          <SelectItem value="mobile">📱 Mobile Payment</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="expense-description">Description (Optional)</Label>
                      <Input
                        id="expense-description"
                        placeholder="Additional notes..."
                        value={newExpense.description}
                        onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                      />
                    </div>
                    <Button onClick={addExpense} className="w-full">
                      Add Expense
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-3">
              {expenses.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <DollarSign className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-lg text-muted-foreground">
                      No expenses yet. Start tracking your spending!
                    </p>
                  </CardContent>
                </Card>
              ) : (
                expenses.map((expense) => {
                  const categoryInfo = categories.find(c => c.value === expense.category);
                  return (
                    <Card key={expense.id}>
                      <CardContent className="py-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full ${getCategoryColor(expense.category)} flex items-center justify-center text-white text-lg`}>
                              {categoryInfo?.icon}
                            </div>
                            <div>
                              <h4 className="font-semibold">{expense.title}</h4>
                              <p className="text-sm text-muted-foreground">
                                {categoryInfo?.label} • {new Date(expense.expense_date).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold">${parseFloat(expense.amount).toFixed(2)}</p>
                            <p className="text-xs text-muted-foreground">{expense.payment_method}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </TabsContent>

          {/* Bill Split Tab */}
          <TabsContent value="split" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Bill Splitting
                </CardTitle>
                <CardDescription>
                  Split expenses with your travel group
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-lg text-muted-foreground mb-4">
                    Bill splitting feature coming soon!
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Easily split expenses with friends and track who owes what
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Smart SOS Tab */}
          <TabsContent value="safety" className="space-y-6">
            <Card className="border-2 border-red-500/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-red-500" />
                  Smart SOS - AI Safety Monitoring
                </CardTitle>
                <CardDescription>
                  Automatic abnormal situation detection and emergency assistance
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {sosStatus && (
                  <div className={`p-4 rounded-lg border-2 ${sosStatus.is_safe ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`h-3 w-3 rounded-full ${sosStatus.is_safe ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
                      <span className={`font-semibold ${sosStatus.is_safe ? 'text-green-900 dark:text-green-100' : 'text-red-900 dark:text-red-100'}`}>
                        {sosStatus.is_safe ? 'Location Safe' : 'Alert: Abnormal Situation Detected'}
                      </span>
                    </div>
                    <p className={`text-sm ${sosStatus.is_safe ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                      {sosStatus.in_safe_zone 
                        ? 'You are within your designated safe zone' 
                        : `You are ${sosStatus.distance_to_safe_zone}m from your safe zone`}
                    </p>
                  </div>
                )}

                <Button onClick={getEmergencyInfo} disabled={loading} className="w-full" variant="destructive">
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Getting Emergency Info...
                    </>
                  ) : (
                    <>
                      <Phone className="mr-2 h-4 w-4" />
                      Get Emergency Contacts & Embassy Locations
                    </>
                  )}
                </Button>

                {emergencyInfo && (
                  <Card className="bg-red-50 dark:bg-red-950">
                    <CardHeader>
                      <CardTitle className="text-lg">Emergency Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {emergencyInfo.emergency_info.emergency_numbers && (
                        <div>
                          <h4 className="font-semibold mb-2">Emergency Numbers</h4>
                          <div className="space-y-1 text-sm">
                            {Object.entries(emergencyInfo.emergency_info.emergency_numbers).map(([key, value]: [string, any]) => (
                              <p key={key}>
                                <strong>{key}:</strong> {value}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}

                      {emergencyInfo.universal_numbers && (
                        <div>
                          <h4 className="font-semibold mb-2">Universal Numbers</h4>
                          <div className="space-y-1 text-sm">
                            <p><strong>International Emergency:</strong> {emergencyInfo.universal_numbers.international_emergency}</p>
                            <p><strong>US Embassy Emergency:</strong> {emergencyInfo.universal_numbers.us_embassy_emergency}</p>
                          </div>
                        </div>
                      )}

                      {emergencyInfo.emergency_info.raw && (
                        <div>
                          <h4 className="font-semibold mb-2">Additional Information</h4>
                          <p className="text-sm whitespace-pre-wrap">
                            {emergencyInfo.emergency_info.raw}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">What We Monitor</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-sm">
                        <li>✓ Off-route detection</li>
                        <li>✓ Unusual location patterns</li>
                        <li>✓ No movement alerts</li>
                        <li>✓ Rapid movement detection</li>
                      </ul>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Auto-Response</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-sm">
                        <li>✓ Emergency contact suggestions</li>
                        <li>✓ Embassy location finder</li>
                        <li>✓ Local emergency numbers</li>
                        <li>✓ Safety recommendations</li>
                      </ul>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
