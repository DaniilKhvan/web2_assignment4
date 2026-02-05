const API_BASE = '';
let token = '';
let currentUser = null;

function setMsg(id, text){ const el = document.getElementById(id); if (el) el.textContent = text }

function authHeaders(){ return token ? { 'Content-Type':'application/json', 'Authorization': 'Bearer '+token } : { 'Content-Type':'application/json' } }

async function parseResponse(res){
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')){
    try { return await res.json(); } catch(e){ return { error: 'Invalid JSON' }; }
  }
  const txt = await res.text();
  try { return JSON.parse(txt); } catch{ return { message: txt } }
}

async function register(){
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();
  if (!username || !password) return setMsg('auth-msg','Enter username and password');
  try {
    const res = await fetch(API_BASE + '/auth/register', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, password }) });
    const j = await parseResponse(res);
    setMsg('auth-msg', j.message || j.error || JSON.stringify(j));
  } catch (err) {
    setMsg('auth-msg', 'Network error');
    console.error(err);
  }
}

async function login(){
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();
  if (!username || !password) return setMsg('auth-msg','Enter username and password');
  try {
    const res = await fetch(API_BASE + '/auth/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, password }) });
    const j = await parseResponse(res);
    if (j.token) { token = j.token; setMsg('auth-msg','Logged in'); await loadMe(); await loadTasks(); updateUIAuth(); } else setMsg('auth-msg', j.error || 'Login failed');
  } catch (err) {
    setMsg('auth-msg','Network error');
    console.error(err);
  }
}

async function logout(){ token = ''; currentUser = null; setMsg('auth-msg','Logged out'); document.getElementById('task-list').innerHTML=''; updateUIAuth(); }

async function loadMe(){
  if (!token) return;
  try {
    const res = await fetch(API_BASE + '/auth/me', { headers: { 'Authorization': 'Bearer '+token } });
    if (res.ok){ currentUser = await parseResponse(res); } else { currentUser = null; }
  } catch (err) {
    currentUser = null;
    console.error(err);
  }
  updateUIAuth();
}

function updateUIAuth(){
  const info = document.getElementById('user-info');
  if (currentUser){ info.textContent = `${currentUser.username} (${currentUser.role || 'user'})`; document.getElementById('auth-form').style.display='none'; document.getElementById('create').style.display='block'; } else { info.textContent = 'Not logged in'; document.getElementById('auth-form').style.display='block'; document.getElementById('create').style.display='none'; }
}

async function createTask(){
  const title = document.getElementById('title').value.trim();
  const description = document.getElementById('description').value.trim();
  if (!title || !description) return setMsg('create-msg','Title and description required');
  try {
    const res = await fetch(API_BASE + '/tasks', { method:'POST', headers: authHeaders(), body: JSON.stringify({ title, description }) });
    const j = await parseResponse(res);
    setMsg('create-msg', j.error ? (j.error) : 'Created');
  } catch (err) {
    setMsg('create-msg','Network error');
    console.error(err);
  }
  document.getElementById('title').value=''; document.getElementById('description').value='';
  await loadTasks();
}

async function loadTasks(){
  if (!token) return;
  try {
    const res = await fetch(API_BASE + '/tasks', { headers:{ 'Authorization': 'Bearer '+token } });
    var j = await parseResponse(res);
  } catch (err) {
    setMsg('create-msg','Network error');
    console.error(err);
    return;
  }
  const list = document.getElementById('task-list');
  list.innerHTML = '';
  if (Array.isArray(j)){
    j.forEach(t => {
      const li = document.createElement('li');
      li.className = 'task-item';
      const title = document.createElement('div');
      title.innerHTML = `<strong>${escapeHtml(t.title)}</strong><div class="task-meta">${escapeHtml(t.description)}</div>`;

      const actions = document.createElement('div');
      actions.className = 'task-actions';

      const statusBtn = document.createElement('button');
      statusBtn.textContent = t.status === 'completed' ? 'Mark Pending' : 'Mark Completed';
      statusBtn.onclick = async () => { await updateStatus(t._id, t.status === 'completed' ? 'pending' : 'completed'); };

      const delBtn = document.createElement('button');
      delBtn.textContent = 'Delete';
      delBtn.style.background = '#ef4444';
      delBtn.onclick = async () => { if (confirm('Delete task?')) await deleteTask(t._id); };

      const meta = document.createElement('div');
      meta.className = 'task-meta small';
      meta.textContent = `Status: ${t.status} • Owner: ${t.owner}`;

      actions.appendChild(statusBtn);
      actions.appendChild(delBtn);

      li.appendChild(title);
      li.appendChild(meta);
      li.appendChild(actions);
      list.appendChild(li);
    });
  } else { list.innerHTML = `<li class="muted">${escapeHtml(j.error || 'No tasks')}</li>` }
}

async function updateStatus(id, status){
  try {
    const res = await fetch(API_BASE + '/tasks/'+id, { method:'PATCH', headers: authHeaders(), body: JSON.stringify({ status }) });
    const j = await parseResponse(res);
    if (res.ok) await loadTasks(); else alert(j.error || 'Failed to update');
  } catch (err) {
    alert('Network error'); console.error(err);
  }
}

async function deleteTask(id){
  try {
    const res = await fetch(API_BASE + '/tasks/'+id, { method:'DELETE', headers: { 'Authorization': 'Bearer '+token } });
    if (res.status === 204) await loadTasks(); else { const j = await parseResponse(res); alert(j.error || 'Failed'); }
  } catch (err) {
    alert('Network error'); console.error(err);
  }
}

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]) }

document.getElementById('btn-register').addEventListener('click', register);
document.getElementById('btn-login').addEventListener('click', login);
document.getElementById('btn-logout').addEventListener('click', logout);
document.getElementById('btn-create').addEventListener('click', createTask);

// initialize UI
updateUIAuth();
