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

    const { userId, latitude, longitude, locationName } = await req.json();

    if (!userId || !latitude || !longitude) {
      throw new Error('Missing required fields: userId, latitude, longitude');
    }

    const integrationsApiKey = Deno.env.get('INTEGRATIONS_API_KEY');
    if (!integrationsApiKey) {
      throw new Error('INTEGRATIONS_API_KEY not configured');
    }

    // Get user's active safe zones
    const { data: safeZones, error: zonesError } = await supabaseClient
      .from('safe_zones')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (zonesError) throw zonesError;

    // Check if user is within any safe zone
    let isInSafeZone = false;
    let nearestSafeZone = null;
    let distanceToNearestZone = Infinity;

    for (const zone of safeZones || []) {
      const distance = calculateDistance(
        latitude,
        longitude,
        zone.center_lat,
        zone.center_lon
      );

      if (distance <= zone.radius_meters) {
        isInSafeZone = true;
        break;
      }

      if (distance < distanceToNearestZone) {
        distanceToNearestZone = distance;
        nearestSafeZone = zone;
      }
    }

    // Get recent location history
    const { data: recentAlerts, error: alertsError } = await supabaseClient
      .from('sos_alerts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (alertsError) throw alertsError;

    // Analyze situation with AI
    const analysisPrompt = `Analyze this traveler's location situation for safety concerns:

Current Location:
- Coordinates: ${latitude}, ${longitude}
- Location Name: ${locationName || 'Unknown'}
- In Safe Zone: ${isInSafeZone ? 'Yes' : 'No'}
- Distance to Nearest Safe Zone: ${isInSafeZone ? '0' : Math.round(distanceToNearestZone)} meters

Safe Zones Configured: ${safeZones?.length || 0}
Recent Alerts: ${recentAlerts?.length || 0}

Determine:
1. Is this an abnormal situation? (off-route, unusual location, potential danger)
2. Severity level: low/medium/high/critical
3. Alert type: off_route/unusual_location/no_concern
4. Recommended actions for the user
5. Should emergency services be notified?

Format as JSON with keys: is_abnormal, severity, alert_type, reason, recommendations, notify_emergency`;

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
      aiAnalysis = jsonMatch ? JSON.parse(jsonMatch[0]) : { 
        is_abnormal: !isInSafeZone,
        severity: !isInSafeZone ? 'medium' : 'low',
        alert_type: !isInSafeZone ? 'off_route' : 'no_concern',
        reason: aiAnalysisText
      };
    } catch (e) {
      aiAnalysis = { 
        is_abnormal: !isInSafeZone,
        severity: !isInSafeZone ? 'medium' : 'low',
        alert_type: !isInSafeZone ? 'off_route' : 'no_concern',
        reason: aiAnalysisText
      };
    }

    // Create SOS alert if abnormal situation detected
    let sosAlert = null;
    if (aiAnalysis.is_abnormal) {
      const { data: alert, error: alertError } = await supabaseClient
        .from('sos_alerts')
        .insert({
          user_id: userId,
          alert_type: aiAnalysis.alert_type || 'unusual_location',
          severity: aiAnalysis.severity || 'medium',
          location_lat: latitude,
          location_lon: longitude,
          location_name: locationName,
          detection_reason: aiAnalysis.reason || 'User location outside safe zones',
          ai_analysis: aiAnalysis,
          status: 'active',
          user_notified: false
        })
        .select()
        .single();

      if (!alertError) {
        sosAlert = alert;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        is_safe: !aiAnalysis.is_abnormal,
        in_safe_zone: isInSafeZone,
        distance_to_safe_zone: isInSafeZone ? 0 : Math.round(distanceToNearestZone),
        ai_analysis: aiAnalysis,
        sos_alert: sosAlert,
        message: aiAnalysis.is_abnormal ? 'Abnormal situation detected' : 'Location is safe'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('SOS detector error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to analyze location'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});

// Calculate distance between two coordinates in meters
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}
