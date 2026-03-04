import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { latitude, longitude, country } = await req.json();

    if (!latitude || !longitude) {
      throw new Error('Missing required fields: latitude, longitude');
    }

    const integrationsApiKey = Deno.env.get('INTEGRATIONS_API_KEY');
    if (!integrationsApiKey) {
      throw new Error('INTEGRATIONS_API_KEY not configured');
    }

    // Use AI to find emergency services and embassy information
    const prompt = `Provide emergency information for a traveler at coordinates ${latitude}, ${longitude}${country ? ` in ${country}` : ''}:

1. Local emergency numbers (police, ambulance, fire department)
2. Nearest hospital or medical center
3. Nearest police station
4. Embassy/Consulate locations for major countries (US, UK, Canada, Australia, etc.)
5. Tourist police or travel assistance hotlines
6. Important safety tips for this location

Format as JSON with keys: emergency_numbers (object with police, ambulance, fire), hospitals (array), police_stations (array), embassies (array with country, address, phone), safety_tips (array), local_emergency_info`;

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
              parts: [{ text: prompt }]
            }
          ]
        })
      }
    );

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      throw new Error(`Emergency locator failed: ${errorText}`);
    }

    // Parse SSE response
    const responseText = await geminiResponse.text();
    let emergencyInfoText = '';
    
    const events = responseText.split('\n\n');
    for (const event of events) {
      if (event.startsWith('data: ')) {
        try {
          const data = JSON.parse(event.substring(6));
          if (data.candidates && data.candidates[0]?.content?.parts) {
            for (const part of data.candidates[0].content.parts) {
              if (part.text) {
                emergencyInfoText += part.text;
              }
            }
          }
        } catch (e) {
          console.error('Failed to parse SSE event:', e);
        }
      }
    }

    let emergencyInfo;
    try {
      const jsonMatch = emergencyInfoText.match(/\{[\s\S]*\}/);
      emergencyInfo = jsonMatch ? JSON.parse(jsonMatch[0]) : { raw: emergencyInfoText };
    } catch (e) {
      emergencyInfo = { raw: emergencyInfoText };
    }

    // Add universal emergency numbers as fallback
    const universalNumbers = {
      international_emergency: '112',
      us_embassy_emergency: '+1-202-501-4444',
      note: 'These are general emergency numbers. Local numbers may vary.'
    };

    return new Response(
      JSON.stringify({
        success: true,
        location: { latitude, longitude, country },
        emergency_info: emergencyInfo,
        universal_numbers: universalNumbers,
        message: 'Emergency information retrieved successfully'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('Emergency locator error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to locate emergency services'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
