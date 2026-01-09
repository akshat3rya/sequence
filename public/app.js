const timelineEl = document.getElementById('timeline');
const modal = document.getElementById('modal');
const addBtn = document.getElementById('addBtn');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const endTimeInput = document.getElementById('endTime');
const categorySelect = document.getElementById('category');

let isLoggedIn = false;
const today = new Date().toISOString().slice(0, 10);

// ---------------- AUTH ----------------

// MUST be global for Google
window.handleGoogleLogin = async function (response) {
  const res = await fetch('/api/auth/google', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({ idToken: response.credential })
});


  if (!res.ok) {
    alert('Login failed');
    return;
  }

  isLoggedIn = true;
  addBtn.classList.remove('hidden');
  document.getElementById('authArea').classList.add('hidden');

  loadDay();
};

async function checkAuth() {
const res = await fetch('/api/me', {
  credentials: 'include'
});
  const data = await res.json();

  if (data.user) {
    isLoggedIn = true;
    addBtn.classList.remove('hidden');
    document.getElementById('authArea').classList.add('hidden');
    loadDay();
  }
}

// Explicit Google button render (reliable)
window.onload = () => {
  if (window.google && google.accounts && google.accounts.id) {
    google.accounts.id.initialize({
      client_id: '406000296064-r95i72l71md27tcfhuboh9ssgge3ri0c.apps.googleusercontent.com',
      callback: window.handleGoogleLogin,
      auto_prompt: false
    });

    google.accounts.id.renderButton(
      document.querySelector('.g_id_signin'),
      { theme: 'outline', size: 'medium' }
    );
  }

  checkAuth();
};

// ---------------- UI ----------------

modal.classList.add('hidden');

addBtn.onclick = () => {
  if (!isLoggedIn) return;
  modal.classList.remove('hidden');
};

cancelBtn.onclick = () => {
  modal.classList.add('hidden');
};

// ---------------- SAVE BLOCK ----------------

saveBtn.onclick = async () => {
  if (!isLoggedIn) {
    alert('Please sign in first');
    return;
  }

  const endTime = endTimeInput.value;
  if (!endTime) {
    alert('Select end time');
    return;
  }

  const [h, m] = endTime.split(':').map(Number);
  const endSlotIndex = h * 4 + m / 15;

  const res = await fetch('/api/block', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      date: today,
      endSlotIndex,
      categoryId: categorySelect.value
    })
  });

  if (!res.ok) {
    alert('Failed to save block');
    return;
  }

  modal.classList.add('hidden');
  loadDay();
};

// ---------------- TIMELINE ----------------

const categoryLabels = {
  work: 'Work',
  study: 'Study',
  rest: 'Rest',
  personal: 'Personal',
  blank: 'Blank'
};

async function loadDay() {
  timelineEl.innerHTML = '';

  const res = await fetch(`/api/day/${today}`);
  if (!res.ok) return;

  const slots = await res.json();
  const blocks = mergeSlots(slots);

  for (const block of blocks) {
    const div = document.createElement('div');
    div.className = `block ${block.categoryId}`;
    div.innerHTML = `
      <strong>${categoryLabels[block.categoryId]}</strong>
      <span>${block.start} – ${block.end}</span>
    `;
    timelineEl.appendChild(div);
  }
}

function mergeSlots(slotMap) {
  const blocks = [];
  let current = null;

  for (let i = 0; i < 96; i++) {
    const cat = slotMap[i] || 'blank';

    if (!current || current.categoryId !== cat) {
      if (current) blocks.push(current);
      current = { categoryId: cat, startSlot: i };
    }
  }

  if (current) blocks.push(current);

  return blocks.map(b => ({
    categoryId: b.categoryId,
    start: slotToTime(b.startSlot),
    end: slotToTime(b.startSlot + blockLength(b, slotMap))
  }));
}

function blockLength(block, slotMap) {
  let len = 0;
  for (let i = block.startSlot; i < 96; i++) {
    if ((slotMap[i] || 'blank') !== block.categoryId) break;
    len++;
  }
  return len;
}

function slotToTime(slot) {
  const h = Math.floor(slot / 4);
  const m = (slot % 4) * 15;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
