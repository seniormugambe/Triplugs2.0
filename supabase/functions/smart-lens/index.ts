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

    const { imageData, scanType, userId, latitude, longitude } = await req.json();

    if (!imageData || !scanType || !userId) {
      throw new Error('Missing required fields: imageData, scanType, userId');
    }

    const integrationsApiKey = Deno.env.get('INTEGRATIONS_API_KEY');
    if (!integrationsApiKey) {
      throw new Error('INTEGRATIONS_API_KEY not configured');
    }

    // Prepare prompt based on scan type
    let prompt = '';
    switch (scanType) {
      case 'landmark':
        prompt = 'Analyze this landmark or location. Provide: 1) Name and location, 2) Historical significance and interesting facts, 3) Best time to visit, 4) Nearby attractions, 5) Cultural context. Be detailed and engaging.';
        break;
      case 'menu':
        prompt = 'Analyze this menu. Provide: 1) List all dishes with translations to English, 2) Identify ingredients, 3) Highlight any common allergens (nuts, dairy, gluten, seafood, etc.), 4) Suggest popular or recommended items, 5) Estimate price range if visible.';
        break;
      case 'allergen':
        prompt = 'Analyze this food item or ingredient list. Identify: 1) All visible ingredients, 2) Common allergens present (nuts, dairy, eggs, soy, wheat/gluten, fish, shellfish, sesame), 3) Potential cross-contamination risks, 4) Safe alternatives if allergens detected. Be thorough and safety-focused.';
        break;
      default:
        prompt = 'Analyze this image in the context of travel and tourism. Provide relevant information, context, and helpful insights for a traveler.';
    }

    // Call Gemini 2.5 Flash API for image analysis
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
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: 'image/jpeg',
                    data: imageData.split(',')[1] || imageData // Remove data:image/jpeg;base64, prefix if present
                  }
                }
              ]
            }
          ]
        })
      }
    );

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      console.error('Gemini API error:', errorText);
      throw new Error(`Image analysis failed: ${errorText}`);
    }

    // Parse SSE response
    const responseText = await geminiResponse.text();
    let analysisText = '';
    
    // Extract text from SSE events
    const events = responseText.split('\n\n');
    for (const event of events) {
      if (event.startsWith('data: ')) {
        try {
          const data = JSON.parse(event.substring(6));
          if (data.candidates && data.candidates[0]?.content?.parts) {
            for (const part of data.candidates[0].content.parts) {
              if (part.text) {
                analysisText += part.text;
              }
            }
          }
        } catch (e) {
          console.error('Failed to parse SSE event:', e);
        }
      }
    }

    if (!analysisText) {
      throw new Error('No analysis text received from Gemini');
    }

    // Upload image to storage
    const fileName = `${userId}/${Date.now()}_scan.jpg`;
    const imageBuffer = Uint8Array.from(atob(imageData.split(',')[1] || imageData), c => c.charCodeAt(0));
    
    const { data: uploadData, error: uploadError } = await supabaseClient.storage
      .from('smart_lens_images')
      .upload(fileName, imageBuffer, {
        contentType: 'image/jpeg',
        upsert: false
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
    }

    // Get public URL
    const { data: urlData } = supabaseClient.storage
      .from('smart_lens_images')
      .getPublicUrl(fileName);

    // Save scan to database
    const { data: scan, error: insertError } = await supabaseClient
      .from('smart_lens_scans')
      .insert({
        user_id: userId,
        image_url: urlData.publicUrl,
        scan_type: scanType,
        analysis_result: {
          text: analysisText,
          timestamp: new Date().toISOString()
        },
        location_lat: latitude || null,
        location_lon: longitude || null
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return new Response(
      JSON.stringify({
        success: true,
        scan,
        analysis: analysisText,
        message: 'Image analyzed successfully'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('Smart lens error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to analyze image'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
