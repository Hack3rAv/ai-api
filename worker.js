export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response("Only POST requests are allowed.", { status: 405, headers: corsHeaders });
    }

    try {
      const body = await request.json();
      
      // Ollama usually sends the text in 'prompt' (for /api/generate) 
      // or inside a 'messages' array (for /api/chat). This handles both.
      const userText = body.prompt || (body.messages && body.messages[body.messages.length - 1].content);

      if (!userText) {
        return new Response("Missing prompt data.", { status: 400, headers: corsHeaders });
      }

      // Run the Cloudflare AI model
      const aiResponse = await env.AI.run('@cf/meta/llama-3-8b-instruct', {
        messages: [{ role: "user", content: userText }]
      });

      // Format the response EXACTLY like Ollama does so your system doesn't break
      const ollamaStyleResponse = {
        model: "cloudflare-llama-3",
        created_at: new Date().toISOString(),
        response: aiResponse.response,
        done: true
      };

      return new Response(JSON.stringify(ollamaStyleResponse), {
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
