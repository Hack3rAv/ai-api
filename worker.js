export default {
  async fetch(request, env) {
    // Basic CORS so you can hit this from any of your web apps
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    // Handle preflight requests
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response("Only POST requests are allowed.", { status: 405, headers: corsHeaders });
    }

    try {
      const body = await request.json();
      
      if (!body.prompt) {
        return new Response("Missing 'prompt' in JSON body.", { status: 400, headers: corsHeaders });
      }

      // Run the Cloudflare AI model
      const aiResponse = await env.AI.run('@cf/meta/llama-3-8b-instruct', {
        messages: [{ role: "user", content: body.prompt }]
      });

      return new Response(JSON.stringify(aiResponse), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });

    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }
  }
};