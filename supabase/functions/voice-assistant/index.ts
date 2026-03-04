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

    const { audioData, userId, conversationHistory, latitude, longitude } = await req.json();

    if (!audioData || !userId) {
      throw new Error('Missing required fields: audioData, userId');
    }

    const integrationsApiKey = Deno.env.get('INTEGRATIONS_API_KEY');
    if (!integrationsApiKey) {
      throw new Error('INTEGRATIONS_API_KEY not configured');
    }

    // Step 1: Convert speech to text
    const audioBuffer = Uint8Array.from(atob(audioData.split(',')[1] || audioData), c => c.charCodeAt(0));
    const audioBlob = new Blob([audioBuffer], { type: 'audio/webm' });
    
    const transcriptionFormData = new FormData();
    transcriptionFormData.append('file', audioBlob, 'audio.webm');
    transcriptionFormData.append('response_format', 'json');

    const transcriptionResponse = await fetch(
      'https://app-9ttoofm23gg1-api-DY8MNQoqOnMa.gateway.appmedo.com/v1/audio/transcriptions',
      {
        method: 'POST',
        headers: {
          'X-Gateway-Authorization': `Bearer ${integrationsApiKey}`,
        },
        body: transcriptionFormData
      }
    );

    if (!transcriptionResponse.ok) {
      const errorText = await transcriptionResponse.text();
      throw new Error(`Speech-to-text failed: ${errorText}`);
    }

    const transcriptionData = await transcriptionResponse.json();
    const transcribedText = transcriptionData.text;

    if (!transcribedText) {
      throw new Error('No text transcribed from audio');
    }

    // Step 2: Process with Gemini for intelligent response
    const conversationContext = conversationHistory || [];
    const geminiContents = [
      {
        role: 'user',
        parts: [
          {
            text: `You are a helpful travel companion AI assistant. The user is traveling and needs assistance. Provide concise, helpful, and friendly responses. User's question: ${transcribedText}`
          }
        ]
      }
    ];

    // Add conversation history if available
    if (conversationContext.length > 0) {
      conversationContext.slice(-5).forEach((msg: any) => {
        geminiContents.unshift({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.text }]
        });
      });
    }

    const geminiResponse = await fetch(
      'https://app-9ttoofm23gg1-api-VaOwP8E7dJqa.gateway.appmedo.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gateway-Authorization': `Bearer ${integrationsApiKey}`,
        },
        body: JSON.stringify({
          contents: geminiContents
        })
      }
    );

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      throw new Error(`AI response failed: ${errorText}`);
    }

    // Parse SSE response
    const responseText = await geminiResponse.text();
    let aiResponseText = '';
    
    const events = responseText.split('\n\n');
    for (const event of events) {
      if (event.startsWith('data: ')) {
        try {
          const data = JSON.parse(event.substring(6));
          if (data.candidates && data.candidates[0]?.content?.parts) {
            for (const part of data.candidates[0].content.parts) {
              if (part.text) {
                aiResponseText += part.text;
              }
            }
          }
        } catch (e) {
          console.error('Failed to parse SSE event:', e);
        }
      }
    }

    if (!aiResponseText) {
      throw new Error('No response received from AI');
    }

    // Step 3: Convert response to speech
    const ttsResponse = await fetch(
      'https://app-9ttoofm23gg1-api-GYX1lzGw01Xa.gateway.appmedo.com/v1/audio/speech',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gateway-Authorization': `Bearer ${integrationsApiKey}`,
        },
        body: JSON.stringify({
          input: aiResponseText,
          voice: 'heart',
          response_format: 'mp3'
        })
      }
    );

    if (!ttsResponse.ok) {
      const errorText = await ttsResponse.text();
      console.error('TTS error:', errorText);
    }

    let responseAudioUrl = null;
    if (ttsResponse.ok) {
      const audioArrayBuffer = await ttsResponse.arrayBuffer();
      const audioFileName = `${userId}/${Date.now()}_response.mp3`;
      
      const { data: audioUploadData, error: audioUploadError } = await supabaseClient.storage
        .from('voice_recordings')
        .upload(audioFileName, audioArrayBuffer, {
          contentType: 'audio/mpeg',
          upsert: false
        });

      if (!audioUploadError) {
        const { data: audioUrlData } = supabaseClient.storage
          .from('voice_recordings')
          .getPublicUrl(audioFileName);
        responseAudioUrl = audioUrlData.publicUrl;
      }
    }

    // Save conversation to database
    const updatedContext = [
      ...conversationContext,
      { role: 'user', text: transcribedText },
      { role: 'assistant', text: aiResponseText }
    ];

    const { data: conversation, error: insertError } = await supabaseClient
      .from('voice_conversations')
      .insert({
        user_id: userId,
        transcribed_text: transcribedText,
        response_text: aiResponseText,
        response_audio_url: responseAudioUrl,
        conversation_context: updatedContext,
        location_lat: latitude || null,
        location_lon: longitude || null
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return new Response(
      JSON.stringify({
        success: true,
        conversation,
        transcribedText,
        responseText: aiResponseText,
        responseAudioUrl,
        conversationContext: updatedContext,
        message: 'Voice processed successfully'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('Voice assistant error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to process voice'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
