const messagesEl = document.getElementById('messages');
const composer = document.getElementById('composer');
const input = document.getElementById('input');
const sendBtn = document.getElementById('send');
const clearBtn = document.getElementById('clear');

const state = {
  language: 'de',
  mode: 'chat',
  history: [],
  busy: false,
};

function bindSegmented(id, key) {
  document.getElementById(id).addEventListener('click', (event) => {
    const button = event.target.closest('button[data-' + key + ']');
    if (!button) return;
    state[key] = button.dataset[key];
    for (const sibling of button.parentElement.children) {
      sibling.classList.toggle('active', sibling === button);
    }
  });
}

bindSegmented('language-switch', 'language');
bindSegmented('mode-switch', 'mode');

function addMessage(role, text) {
  const div = document.createElement('div');
  div.className = 'message ' + role;
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return div;
}

function setBusy(busy) {
  state.busy = busy;
  sendBtn.disabled = busy;
  input.disabled = busy;
  input.placeholder = busy ? 'Le tuteur réfléchit…' : 'Écris ici…';
}

composer.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text || state.busy) return;
  input.value = '';
  addMessage('user', text);
  state.history.push({ role: 'user', content: text });
  setBusy(true);
  const pending = addMessage('assistant', '…');
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: state.language,
        mode: state.mode,
        messages: state.history,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Erreur inconnue');
    pending.textContent = data.reply;
    state.history.push({ role: 'assistant', content: data.reply });
  } catch (error) {
    pending.textContent = '⚠️ ' + error.message;
    pending.classList.add('error');
    state.history.pop();
  } finally {
    setBusy(false);
    input.focus();
  }
});

clearBtn.addEventListener('click', () => {
  state.history = [];
  messagesEl.innerHTML = '';
  input.focus();
});

input.focus();
