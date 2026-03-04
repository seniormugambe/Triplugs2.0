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

    const { imageUrl, userId, sourcePlatform } = await req.json();

    if (!imageUrl || !userId) {
      throw new Error('Missing required fields: imageUrl and userId');
    }

    // Use Featherless AI for image analysis
    const featherlessApiKey = Deno.env.get('FEATHERLESS_API_KEY');
    if (!featherlessApiKey) {
      throw new Error('FEATHERLESS_API_KEY not configured');
    }

    // Analyze image with AI vision model
    const visionResponse = await fetch('https://api.featherless.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${featherlessApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'meta-llama/Llama-3.2-11B-Vision-Instruct',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Analyze this travel/tourism image and provide: 1) The likely location (city, country, landmark name), 2) Type of place (beach, mountain, city, cultural site, etc.), 3) Key features visible, 4) Suggested activities at this location, 5) Best time to visit. Format as JSON with keys: location, place_type, features, activities, best_time.'
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl
                }
              }
            ]
          }
        ],
        max_tokens: 500,
        temperature: 0.7
      })
    });

    if (!visionResponse.ok) {
      const errorText = await visionResponse.text();
      console.error('Featherless AI error:', errorText);
      throw new Error(`AI vision analysis failed: ${errorText}`);
    }

    const visionData = await visionResponse.json();
    const aiAnalysis = visionData.choices[0]?.message?.content || '{}';
    
    let parsedAnalysis;
    try {
      // Try to extract JSON from the response
      const jsonMatch = aiAnalysis.match(/\{[\s\S]*\}/);
      parsedAnalysis = jsonMatch ? JSON.parse(jsonMatch[0]) : { raw: aiAnalysis };
    } catch (e) {
      parsedAnalysis = { raw: aiAnalysis };
    }

    // Extract location information
    const identifiedLocation = parsedAnalysis.location || 'Unknown Location';
    
    // Try to geocode the location
    let latitude = null;
    let longitude = null;
    
    if (identifiedLocation !== 'Unknown Location') {
      // Use a simple geocoding approach (in production, use a proper geocoding API)
      // For now, we'll store null and let the user confirm the location
      console.log('Location identified:', identifiedLocation);
    }

    // Create social inspiration record
    const { data: inspiration, error: insertError } = await supabaseClient
      .from('social_inspirations')
      .insert({
        user_id: userId,
        image_url: imageUrl,
        source_platform: sourcePlatform || 'other',
        identified_location: identifiedLocation,
        identified_location_lat: latitude,
        identified_location_lon: longitude,
        ai_analysis: parsedAnalysis,
        status: 'completed'
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // Generate itinerary based on the analysis
    const itineraryPrompt = `Based on this location analysis: ${JSON.stringify(parsedAnalysis)}, create a 3-day travel itinerary. Include: day-by-day activities, recommended venues, estimated costs, and travel tips. Format as JSON with structure: { days: [{ day: 1, activities: [], venues: [], estimated_cost: 0 }], total_cost: 0, tips: [] }`;

    const itineraryResponse = await fetch('https://api.featherless.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${featherlessApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'meta-llama/Meta-Llama-3.1-8B-Instruct',
        messages: [
          {
            role: 'system',
            content: 'You are a travel planning expert. Create detailed, practical itineraries based on location information.'
          },
          {
            role: 'user',
            content: itineraryPrompt
          }
        ],
        max_tokens: 1000,
        temperature: 0.8
      })
    });

    let itineraryData = { days: [], total_cost: 0, tips: [] };
    
    if (itineraryResponse.ok) {
      const itineraryResult = await itineraryResponse.json();
      const itineraryText = itineraryResult.choices[0]?.message?.content || '{}';
      
      try {
        const jsonMatch = itineraryText.match(/\{[\s\S]*\}/);
        itineraryData = jsonMatch ? JSON.parse(jsonMatch[0]) : { days: [], total_cost: 0, tips: [], raw: itineraryText };
      } catch (e) {
        itineraryData = { days: [], total_cost: 0, tips: [], raw: itineraryText };
      }
    }

    // Create custom itinerary
    const { data: itinerary, error: itineraryError } = await supabaseClient
      .from('custom_itineraries')
      .insert({
        user_id: userId,
        title: `Trip to ${identifiedLocation}`,
        description: `AI-generated itinerary inspired by social media`,
        inspiration_id: inspiration.id,
        itinerary_data: itineraryData,
        total_estimated_cost: itineraryData.total_cost || 0,
        duration_days: itineraryData.days?.length || 3
      })
      .select()
      .single();

    if (itineraryError) {
      console.error('Itinerary creation error:', itineraryError);
    }

    // Update inspiration with itinerary ID
    if (itinerary) {
      await supabaseClient
        .from('social_inspirations')
        .update({ generated_itinerary_id: itinerary.id })
        .eq('id', inspiration.id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        inspiration,
        itinerary,
        message: `Successfully analyzed image and created itinerary for ${identifiedLocation}`
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('Social inspiration error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to process social inspiration'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
