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
    const { userId, requestType, preferences, budgetMin, budgetMax, dateFrom, dateTo } = await req.json();

    if (!userId || !requestType || !preferences) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user preferences
    const { data: userPrefs } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    // AI-powered recommendation logic
    let recommendations = [];
    let query;

    switch (requestType) {
      case 'event':
        query = supabase.from('events').select('*');
        
        if (dateFrom) {
          query = query.gte('start_date', dateFrom);
        }
        if (dateTo) {
          query = query.lte('end_date', dateTo);
        }
        if (budgetMin && budgetMax) {
          query = query.gte('price', budgetMin).lte('price', budgetMax);
        }
        
        const { data: events } = await query.limit(10);
        
        // Score and rank events based on preferences
        recommendations = (events || []).map((event: any) => {
          let score = 0;
          
          // Match with user interests
          if (userPrefs?.interests && preferences.interests) {
            const matchingInterests = preferences.interests.filter((interest: string) =>
              userPrefs.interests.includes(interest)
            );
            score += matchingInterests.length * 10;
          }
          
          // Budget fit
          if (event.price >= budgetMin && event.price <= budgetMax) {
            score += 20;
          }
          
          // Popularity bonus
          score += Math.min(event.capacity || 0, 100) / 10;
          
          return {
            ...event,
            score,
            matchReason: `Matches ${score > 30 ? 'strongly' : 'well'} with your preferences`,
            dynamicPrice: event.price * (userPrefs?.loyalty_tier === 'platinum' ? 0.85 : 
                                        userPrefs?.loyalty_tier === 'gold' ? 0.90 : 
                                        userPrefs?.loyalty_tier === 'silver' ? 0.95 : 1.0)
          };
        }).sort((a: any, b: any) => b.score - a.score).slice(0, 5);
        break;

      case 'venue':
        query = supabase.from('venues').select('*');
        
        if (budgetMin && budgetMax) {
          query = query.gte('price_per_night', budgetMin).lte('price_per_night', budgetMax);
        }
        
        const { data: venues } = await query.limit(10);
        
        recommendations = (venues || []).map((venue: any) => {
          let score = 0;
          
          // Capacity match
          if (preferences.groupSize && venue.capacity >= preferences.groupSize) {
            score += 15;
          }
          
          // Amenities match
          if (preferences.amenities && venue.amenities) {
            const matchingAmenities = preferences.amenities.filter((amenity: string) =>
              venue.amenities.includes(amenity)
            );
            score += matchingAmenities.length * 5;
          }
          
          // Budget fit
          if (venue.price_per_night >= budgetMin && venue.price_per_night <= budgetMax) {
            score += 20;
          }
          
          return {
            ...venue,
            score,
            matchReason: `Perfect for groups of ${preferences.groupSize || 'any size'}`,
            dynamicPrice: venue.price_per_night * (userPrefs?.loyalty_tier === 'platinum' ? 0.85 : 
                                                   userPrefs?.loyalty_tier === 'gold' ? 0.90 : 
                                                   userPrefs?.loyalty_tier === 'silver' ? 0.95 : 1.0)
          };
        }).sort((a: any, b: any) => b.score - a.score).slice(0, 5);
        break;

      case 'tour_guide':
        query = supabase.from('tour_guides').select('*');
        
        if (budgetMin && budgetMax) {
          query = query.gte('hourly_rate', budgetMin).lte('hourly_rate', budgetMax);
        }
        
        const { data: guides } = await query.limit(10);
        
        recommendations = (guides || []).map((guide: any) => {
          let score = 0;
          
          // Language match
          if (preferences.languages && guide.languages) {
            const matchingLanguages = preferences.languages.filter((lang: string) =>
              guide.languages.includes(lang)
            );
            score += matchingLanguages.length * 15;
          }
          
          // Specialty match
          if (preferences.specialties && guide.specialties) {
            const matchingSpecialties = preferences.specialties.filter((spec: string) =>
              guide.specialties.includes(spec)
            );
            score += matchingSpecialties.length * 10;
          }
          
          // Rating bonus
          score += guide.rating * 5;
          
          // Experience bonus
          score += Math.min(guide.experience_years, 20);
          
          return {
            ...guide,
            score,
            matchReason: `${guide.experience_years} years experience, ${guide.rating.toFixed(1)}★ rating`,
            dynamicPrice: guide.hourly_rate * (userPrefs?.loyalty_tier === 'platinum' ? 0.85 : 
                                               userPrefs?.loyalty_tier === 'gold' ? 0.90 : 
                                               userPrefs?.loyalty_tier === 'silver' ? 0.95 : 1.0)
          };
        }).sort((a: any, b: any) => b.score - a.score).slice(0, 5);
        break;

      default:
        throw new Error('Invalid request type');
    }

    // Create booking request record
    const { data: bookingRequest, error: insertError } = await supabase
      .from('booking_requests')
      .insert({
        user_id: userId,
        request_type: requestType,
        preferences,
        budget_min: budgetMin,
        budget_max: budgetMax,
        date_from: dateFrom,
        date_to: dateTo,
        status: 'completed',
        ai_recommendations: recommendations
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return new Response(
      JSON.stringify({
        success: true,
        requestId: bookingRequest.id,
        recommendations,
        message: `Found ${recommendations.length} personalized recommendations for you`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in agentic-booking function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
