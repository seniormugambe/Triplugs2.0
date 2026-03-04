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
    const { text, targetLanguage, sourceLanguage } = await req.json();

    if (!text || !targetLanguage) {
      throw new Error('Missing required fields: text, targetLanguage');
    }

    const integrationsApiKey = Deno.env.get('INTEGRATIONS_API_KEY');
    if (!integrationsApiKey) {
      throw new Error('INTEGRATIONS_API_KEY not configured');
    }

    const requestBody: any = {
      q: text,
      target: targetLanguage,
      format: 'text'
    };

    if (sourceLanguage) {
      requestBody.source = sourceLanguage;
    }

    const translateResponse = await fetch(
      'https://app-9ttoofm23gg1-api-GaDwZ8DX7jPY.gateway.appmedo.com/language/translate/v2',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gateway-Authorization': `Bearer ${integrationsApiKey}`,
        },
        body: JSON.stringify(requestBody)
      }
    );

    if (!translateResponse.ok) {
      const errorText = await translateResponse.text();
      throw new Error(`Translation failed: ${errorText}`);
    }

    const translateData = await translateResponse.json();
    const translatedText = translateData.data.translations[0].translatedText;
    const detectedLanguage = translateData.data.translations[0].detectedSourceLanguage;

    return new Response(
      JSON.stringify({
        success: true,
        translatedText,
        detectedSourceLanguage: detectedLanguage,
        targetLanguage,
        originalText: text
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('Translation error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to translate text'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
