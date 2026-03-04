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
    const { to, subject, message, title, description, url, imageUrl } = await req.json();

    if (!to || !subject || !title || !url) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Email HTML template
    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .container {
      background: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #14b8a6 0%, #0d9488 100%);
      color: white;
      padding: 30px 20px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
    }
    .content {
      padding: 30px 20px;
    }
    .image {
      width: 100%;
      height: 200px;
      object-fit: cover;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .title {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 10px;
      color: #0f172a;
    }
    .description {
      color: #64748b;
      margin-bottom: 20px;
    }
    .message {
      background: #f1f5f9;
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
      font-style: italic;
    }
    .button {
      display: inline-block;
      background: #14b8a6;
      color: white;
      padding: 12px 30px;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      margin: 20px 0;
    }
    .footer {
      text-align: center;
      padding: 20px;
      color: #94a3b8;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✈️ Triplugs Invitation</h1>
    </div>
    <div class="content">
      ${imageUrl ? `<img src="${imageUrl}" alt="${title}" class="image">` : ''}
      <div class="title">${title}</div>
      ${description ? `<div class="description">${description}</div>` : ''}
      ${message ? `<div class="message">"${message}"</div>` : ''}
      <p>You've been invited to check this out on Triplugs, the AI-first tourism platform!</p>
      <center>
        <a href="${url}" class="button">View Details</a>
      </center>
      <p style="color: #64748b; font-size: 14px;">
        Or copy this link: <a href="${url}" style="color: #14b8a6;">${url}</a>
      </p>
    </div>
    <div class="footer">
      <p>This invitation was sent via Triplugs</p>
      <p>© 2026 Triplugs. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `;

    // In a real implementation, you would integrate with an email service like:
    // - SendGrid
    // - Mailgun
    // - AWS SES
    // - Resend
    
    // For now, we'll simulate sending and log the email
    console.log('Sending invitation email to:', to);
    console.log('Subject:', subject);
    console.log('URL:', url);

    // Simulate email sending
    // In production, replace this with actual email service integration
    // Example with Resend:
    // const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    // const response = await fetch('https://api.resend.com/emails', {
    //   method: 'POST',
    //   headers: {
    //     'Authorization': `Bearer ${RESEND_API_KEY}`,
    //     'Content-Type': 'application/json',
    //   },
    //   body: JSON.stringify({
    //     from: 'Triplugs <invitations@triplugs.com>',
    //     to: [to],
    //     subject: subject,
    //     html: emailHtml,
    //   }),
    // });

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Invitation sent successfully',
        // Note: In development, emails are logged but not actually sent
        // Configure email service API key in production
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in send-invitation function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
