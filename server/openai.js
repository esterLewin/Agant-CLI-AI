const fs = require('fs');

const OPENAI_KEY = process.env.OPENAI_API_KEY || (() => {
  try { const env = fs.readFileSync('server/.env','utf8');
    const m = env.match(/OPENAI_API_KEY=(.*)/);
    return m ? m[1].trim() : null;
  } catch(e) { return null; }
})();

if (!OPENAI_KEY) {
  console.warn('OPENAI_API_KEY not set; OpenAI integration disabled');
}

async function selectToolWithModel(userInput) {
  if (!OPENAI_KEY) return null;

  const systemPrompt = `You are a helper that maps user requests to one of these tools: calculator, browser, clock, or UNSUPPORTED. Return only a JSON object with keys: tool and reason. tool must be one of ["calculator","browser","clock","UNSUPPORTED"].`;

  const body = {
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userInput }
    ],
    max_tokens: 100,
    temperature: 0
  };

  if (typeof fetch !== 'function') throw new Error('fetch is not available in this Node runtime');

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${OPENAI_KEY}` },
    body: JSON.stringify(body)
  });

  if (!resp.ok) {
    const t = await resp.text();
    throw new Error('OpenAI error: ' + t);
  }

  const j = await resp.json();
  const txt = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
  if (!txt) return null;

  // Try to extract JSON from the model output
  const m = txt.match(/\{([\s\S]*)\}/);
  if (!m) return null;
  try {
    const parsed = JSON.parse(m[0]);
    return parsed;
  } catch (e) {
    // fallback: try to find a tool word
    const s = txt.toLowerCase();
    if (s.includes('calculator')) return { tool: 'calculator', reason: txt };
    if (s.includes('browser')) return { tool: 'browser', reason: txt };
    if (s.includes('clock')) return { tool: 'clock', reason: txt };
    return { tool: 'UNSUPPORTED', reason: txt };
  }
}

module.exports = { selectToolWithModel };
