import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { userId, budgetId } = await req.json();

    if (!userId || !budgetId) {
      throw new Error('Missing required fields: userId, budgetId');
    }

    const integrationsApiKey = Deno.env.get('INTEGRATIONS_API_KEY');
    if (!integrationsApiKey) {
      throw new Error('INTEGRATIONS_API_KEY not configured');
    }

    // Get budget details
    const { data: budget, error: budgetError } = await supabaseClient
      .from('budgets')
      .select('*')
      .eq('id', budgetId)
      .eq('user_id', userId)
      .single();

    if (budgetError) throw budgetError;

    // Get expenses for the budget period
    const { data: expenses, error: expensesError } = await supabaseClient
      .from('expenses')
      .select('*')
      .eq('user_id', userId)
      .gte('expense_date', budget.start_date)
      .lte('expense_date', budget.end_date)
      .order('expense_date', { ascending: false });

    if (expensesError) throw expensesError;

    // Calculate spending by category
    const categorySpending: Record<string, number> = {};
    let totalSpent = 0;

    expenses.forEach((expense: any) => {
      const amount = parseFloat(expense.amount);
      totalSpent += amount;
      categorySpending[expense.category] = (categorySpending[expense.category] || 0) + amount;
    });

    // Prepare data for AI analysis
    const analysisPrompt = `Analyze this travel budget and spending pattern:

Budget Details:
- Total Budget: $${budget.total_budget} ${budget.currency}
- Period: ${budget.start_date} to ${budget.end_date}
- Total Spent: $${totalSpent.toFixed(2)}
- Remaining: $${(budget.total_budget - totalSpent).toFixed(2)}

Spending by Category:
${Object.entries(categorySpending).map(([cat, amt]) => `- ${cat}: $${amt.toFixed(2)}`).join('\n')}

Recent Expenses (last 5):
${expenses.slice(0, 5).map((e: any) => `- ${e.title}: $${e.amount} (${e.category})`).join('\n')}

Provide:
1. Spending pattern analysis
2. Budget prediction: Will the user go over budget? By how much?
3. Category-specific insights and recommendations
4. Money-saving tips for remaining days
5. Alert level: low/medium/high/critical

Format as JSON with keys: analysis, prediction, over_budget_risk, estimated_overspend, recommendations, alert_level, insights`;

    // Call Gemini for AI analysis
    const geminiResponse = await fetch(
      'https://app-9ttoofm23gg1-api-VaOwP8E7dJqa.gateway.appmedo.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gateway-Authorization': `Bearer ${integrationsApiKey}`,
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: analysisPrompt }]
            }
          ]
        })
      }
    );

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      throw new Error(`AI analysis failed: ${errorText}`);
    }

    // Parse SSE response
    const responseText = await geminiResponse.text();
    let aiAnalysisText = '';
    
    const events = responseText.split('\n\n');
    for (const event of events) {
      if (event.startsWith('data: ')) {
        try {
          const data = JSON.parse(event.substring(6));
          if (data.candidates && data.candidates[0]?.content?.parts) {
            for (const part of data.candidates[0].content.parts) {
              if (part.text) {
                aiAnalysisText += part.text;
              }
            }
          }
        } catch (e) {
          console.error('Failed to parse SSE event:', e);
        }
      }
    }

    let aiAnalysis;
    try {
      const jsonMatch = aiAnalysisText.match(/\{[\s\S]*\}/);
      aiAnalysis = jsonMatch ? JSON.parse(jsonMatch[0]) : { raw: aiAnalysisText };
    } catch (e) {
      aiAnalysis = { raw: aiAnalysisText };
    }

    // Calculate budget status
    const percentageUsed = (totalSpent / budget.total_budget) * 100;
    const daysRemaining = Math.ceil((new Date(budget.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    const dailyBudgetRemaining = daysRemaining > 0 ? (budget.total_budget - totalSpent) / daysRemaining : 0;

    const result = {
      budget: {
        id: budget.id,
        total: budget.total_budget,
        spent: totalSpent,
        remaining: budget.total_budget - totalSpent,
        percentage_used: percentageUsed,
        days_remaining: daysRemaining,
        daily_budget_remaining: dailyBudgetRemaining
      },
      category_spending: categorySpending,
      ai_analysis: aiAnalysis,
      alerts: {
        over_threshold: percentageUsed >= (budget.alert_threshold * 100),
        over_budget: totalSpent > budget.total_budget,
        high_burn_rate: expenses.length > 0 && (totalSpent / expenses.length) > (budget.total_budget / 30)
      }
    };

    return new Response(
      JSON.stringify({
        success: true,
        result,
        message: 'Budget analyzed successfully'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('Budget analyzer error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to analyze budget'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
