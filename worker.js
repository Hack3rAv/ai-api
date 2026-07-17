// 1. Define the list of Cloudflare models you want to make available
const AVAILABLE_MODELS = [
  "@cf/meta/llama-3-8b-instruct",       // Fast, great all-rounder
  "@cf/mistral/mistral-7b-instruct-v0.1", // Great for coding/logic
  "@cf/google/gemma-7b-it",             // Google's open weights model
  "@cf/qwen/qwen1.5-7b-chat-awq",    // Great for multilingual tasks
  "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b"
];

const HTML_CONTENT = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>API Status | Neopix</title>
    <style>
        body { background-color: #050505; color: #ffffff; font-family: 'Courier New', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; text-align: center; }
        .status-container { border: 1px solid rgba(0, 243, 255, 0.2); padding: 40px 60px; border-radius: 12px; background: rgba(10, 10, 10, 0.8); box-shadow: 0 0 30px rgba(0, 243, 255, 0.05); }
        h1 { font-size: 2rem; letter-spacing: 3px; margin: 0 0 15px 0; text-transform: uppercase; display: flex; align-items: center; justify-content: center; gap: 15px; text-shadow: 0 0 10px rgba(0, 243, 255, 0.4); }
        .pulse { width: 12px; height: 12px; background-color: #00ffcc; border-radius: 50%; box-shadow: 0 0 10px #00ffcc; animation: blink 1.5s infinite; }
        p { color: #bd00ff; font-size: 1.1rem; margin: 0; letter-spacing: 1px; line-height: 1.6; }
        .model-list { color: #888; font-size: 0.9rem; margin-top: 15px; text-align: left; background: #111; padding: 10px; border-radius: 6px;}
        @keyframes blink { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(1.2); } }
    </style>
</head>
<body>
    <div class="status-container">
        <h1><div class="pulse"></div> System Online</h1>
        <p>Neopix Neural Core Active</p>
        <div class="model-list">
            <strong>Loaded Models:</strong><br>
            ${AVAILABLE_MODELS.map(m => `• ${m.split('/').pop()}`).join('<br>')}
        </div>
    </div>
</body>
</html>
`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === '/' && request.method === 'GET') {
      return new Response(HTML_CONTENT, {
        headers: { "Content-Type": "text/html;charset=UTF-8" }
      });
    }

    // 2. Send ALL available models to the Mantraa AI frontend
    if (url.pathname === '/api/tags' && request.method === 'GET') {
      // Map our array into the format Ollama/Your UI expects
      const formattedModels = AVAILABLE_MODELS.map(modelName => ({ name: modelName }));
      
      return new Response(JSON.stringify({ models: formattedModels }), { 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }

    if (url.pathname === '/api/chat' && request.method === 'POST') {
      try {
        const body = await request.json();
        
        // 3. Use the specific model requested by the UI, fallback to the first one if missing
        const requestedModel = body.model || AVAILABLE_MODELS[0];

        const aiResponse = await env.AI.run(requestedModel, {
          messages: body.messages,
          max_tokens: 2048
        });

        const ollamaFormat = JSON.stringify({
          model: requestedModel,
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

    return new Response("Not Found", { status: 404, headers: corsHeaders });
  }
};
