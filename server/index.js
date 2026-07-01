const http = require('http');
const { runTool } = require('./tools');
const { selectToolWithModel } = require('./openai');
const fs = require('fs');

const PORT = process.env.PORT || 3000;

function nowISO() { return new Date().toISOString(); }

function logUnsupported(input) {
  const dir = 'server';
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const line = `${nowISO()} UNSUPPORTED: ${input}\n`;
  fs.appendFileSync('server/logs.txt', line);
}

function validateResponse(obj) {
  // Basic validation against expected keys
  const ok = obj && typeof obj === 'object' && typeof obj.type === 'string' && typeof obj.message === 'string' && 'success' in obj;
  return ok;
}

function buildResponse(params) {
  return {
    type: params.type || 'UNKNOWN',
    tool: params.tool || null,
    message: params.message || '',
    success: !!params.success,
    timestamp: nowISO(),
  };
}

function decideTool(input) {
  const s = input.toLowerCase();
  if (s.includes('מחשבון') || s.includes('calculator') || s.includes('calc')) return 'calculator';
  if (s.includes('דפדפן') || s.includes('browser') || s.includes('גלוש')) return 'browser';
  if (s.includes('clock') || s.includes('שעון') || s.includes('שעה')) return 'clock';
  return null;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/agent') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      let parsed;
      try { parsed = JSON.parse(body); } catch (e) {
        const r = buildResponse({ type: 'INVALID_REQUEST', message: 'Invalid JSON in request', success: false });
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(r));
      }

      const input = (parsed.input || '').trim();
      if (!input) {
        const r = buildResponse({ type: 'INVALID_REQUEST', message: 'Empty input', success: false });
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(r));
      }

      // Step 1: is this computer-related?
      const computerKeywords = ['פתח', 'open', 'מחשבון', 'דפדפן', 'שעון', 'calculator', 'browser', 'clock'];
      const isComputer = computerKeywords.some(k => input.toLowerCase().includes(k));
      if (!isComputer) {
        const r = buildResponse({ type: 'NOT_RELEVANT', message: 'אני Agent שמפעיל תוכנות במחשב. מה תרצה שאעשה?', success: false });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(r));
      }

      // Step 2: ask the model to select tool (if OpenAI is available), else fallback to keyword mapping
      let tool = null;
      try {
        const modelChoice = await selectToolWithModel(input);
        if (modelChoice && modelChoice.tool) {
          tool = modelChoice.tool === 'UNSUPPORTED' ? null : modelChoice.tool;
        }
      } catch (e) {
        console.warn('OpenAI selection failed:', e && e.message);
      }

      if (!tool) {
        tool = decideTool(input);
      }

      if (!tool) {
        logUnsupported(input);
        const r = buildResponse({ type: 'UNSUPPORTED', message: 'פעולה זו עדיין אינה נתמכת', success: false });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(r));
      }

      // Step 3: run tool
      try {
        const result = await runTool(tool);
        const out = buildResponse({ type: 'SUCCESS', tool, message: result.message || 'OK', success: result.success });

        // Validate before sending - retry simple fix if needed
        if (!validateResponse(out)) {
          // Try a fallback safe response
          const fallback = buildResponse({ type: 'ERROR', message: 'Internal response validation failed', success: false });
          res.writeHead(500, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify(fallback));
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(out));
      } catch (err) {
        const r = buildResponse({ type: 'ERROR', tool, message: 'Tool execution failed: ' + String(err), success: false });
        res.writeHead(500, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(r));
      }
    });
    return;
  }

  // Serve a tiny status JSON for GET
  if (req.method === 'GET' && req.url === '/api/agent') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ name: 'agent-api', version: '1.0', tools: ['calculator','browser','clock'] }));
    return;
  }

  // Static serve client files if requested
  if (req.method === 'GET' && (req.url === '/' || req.url.startsWith('/client/'))) {
    const p = req.url === '/' ? 'client/index.html' : decodeURIComponent(req.url.slice(1));
    fs.readFile(p, (err, data) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      const ct = p.endsWith('.js') ? 'application/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html';
      res.writeHead(200, { 'Content-Type': ct });
      res.end(data);
    });
    return;
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, () => console.log(`Agent server listening on http://localhost:${PORT}`));
