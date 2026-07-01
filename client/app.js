const sendBtn = document.getElementById('sendBtn');
const inputText = document.getElementById('inputText');
const responseArea = document.getElementById('responseArea');

function renderResponse(obj) {
  // Clear previous
  const card = document.createElement('div');
  card.className = 'response-card ' + (obj.type || '').toLowerCase();

  const header = document.createElement('div');
  header.className = 'resp-type';
  header.textContent = obj.type;
  card.appendChild(header);

  const msg = document.createElement('div');
  msg.className = 'resp-message';
  msg.textContent = obj.message;
  card.appendChild(msg);

  const meta = document.createElement('div');
  meta.className = 'resp-meta';
  meta.textContent = `${obj.tool ? 'tool: ' + obj.tool + ' · ' : ''}${obj.timestamp}`;
  card.appendChild(meta);

  responseArea.prepend(card);
}

async function callAgent(input) {
  try {
    const res = await fetch('/api/agent', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input })
    });
    const data = await res.json();
    renderResponse(data);
  } catch (err) {
    renderResponse({ type: 'ERROR', message: String(err), success: false, timestamp: new Date().toISOString() });
  }
}

sendBtn.addEventListener('click', () => {
  const v = inputText.value.trim();
  if (!v) return;
  callAgent(v);
  inputText.value = '';
});

inputText.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendBtn.click(); });
