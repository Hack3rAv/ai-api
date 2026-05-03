export default {
  async fetch(request, env) {
    // 1. Basic CORS handling
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);

    // 2. MOCK THE OLLAMA TAGS ENDPOINT
    // This allows your UI to connect and populate the model dropdown
    if (url.pathname === '/api/tags' && request.method === 'GET') {
      return new Response(JSON.stringify({
        models: [
          { name: "@cf/meta/llama-3-8b-instruct" } // You can add more Cloudflare models here later
        ]
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // 3. HANDLE THE CHAT ENDPOINT
    if (url.pathname === '/api/chat' && request.method === 'POST') {
      try {
        const body = await request.json();
        
        // Pass the entire chat history (body.messages) to Cloudflare AI
        const aiResponse = await env.AI.run(body.model || '@cf/meta/llama-2-7b-chat-int8', {
          messages: body.messages
        });

        // 4. FORMAT EXACTLY LIKE OLLAMA
        // The "\n" at the very end is CRITICAL because your frontend uses chunk.split('\n')
        const ollamaFormat = JSON.stringify({
          model: body.model,
          message: {
            role: "assistant",
            content: aiResponse.response
          },
          done: true
        }) + "\n";

        return new Response(ollamaFormat, {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });

      } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), { 
          status: 500, headers: corsHeaders 
        });
      }
    }

    // Catch-all for wrong endpoints
    return new Response("Not Found", { status: 404, headers: corsHeaders });
  }
};
