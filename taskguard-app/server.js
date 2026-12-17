'use strict';

// TaskGuard practice app for the AMIT Playwright course.
// A tiny task-management web app that uses only the Node.js standard library.
// Everything lives in memory: restart the container and the app is back to its starting data.

const http = require('node:http');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT) || 3000;
const PRIORITIES = ['low', 'medium', 'high'];

function requiredEnvironment(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Required environment variable ${name} is not set`);
  return value;
}

// Test accounts are supplied through the process environment and are never stored here.
const USERS = {
  [requiredEnvironment('TASKGUARD_ADMIN_EMAIL')]: {
    password: requiredEnvironment('TASKGUARD_ADMIN_PASSWORD'),
    role: 'admin',
  },
  [requiredEnvironment('TASKGUARD_MEMBER_EMAIL')]: {
    password: requiredEnvironment('TASKGUARD_MEMBER_PASSWORD'),
    role: 'member',
  },
};

const sessions = new Map(); // session token -> { email, role }
let nextId = 2;
let tasks = [
  {
    id: 1,
    title: 'Write test plan',
    description: 'Draft the regression test plan for the next release',
    priority: 'medium',
    dueDate: '2030-01-31',
    done: false,
  },
];

// ---------- helpers ----------

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&#39;');
}

function parseCookies(header) {
  const cookies = {};
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index > 0) cookies[part.slice(0, index).trim()] = part.slice(index + 1).trim();
  }
  return cookies;
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie).session;
  return token ? sessions.get(token) || null : null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 100000) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

// Returns the parsed JSON object, or null if the body is not a JSON object
async function readJson(req) {
  try {
    const value = JSON.parse(await readBody(req));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch (error) {
    return null;
  }
}

function send(res, status, type, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}

function sendHtml(res, status, html) {
  send(res, status, 'text/html; charset=utf-8', html);
}

function sendJson(res, status, value) {
  send(res, status, 'application/json; charset=utf-8', JSON.stringify(value));
}

function redirect(res, location, headers = {}) {
  res.writeHead(302, { Location: location, 'Cache-Control': 'no-store', ...headers });
  res.end();
}

// ---------- pages ----------

const STYLE = `
body { font-family: system-ui, Arial, sans-serif; margin: 0; background: #f4f6f8; color: #1d2433; }
nav { display: flex; gap: 16px; align-items: center; padding: 12px 24px; background: #1d2433; }
nav a { color: #ffffff; text-decoration: none; }
nav form { margin-left: auto; }
main { max-width: 760px; margin: 24px auto; padding: 0 16px; }
form.stack { display: grid; gap: 8px; background: #ffffff; padding: 16px; border-radius: 8px; }
input, select, button { font: inherit; padding: 6px 8px; }
ul { list-style: none; padding: 0; }
li { display: flex; gap: 12px; align-items: center; background: #ffffff; margin: 8px 0; padding: 10px 14px; border-radius: 8px; }
li span.title { flex: 1; font-weight: 600; }
li.done span.title { text-decoration: line-through; color: #6b7280; }
.meta { color: #6b7280; font-size: 0.9em; }
.error, [role='alert'] { background: #fde8e8; color: #9b1c1c; padding: 10px 14px; border-radius: 8px; }
table { border-collapse: collapse; background: #ffffff; }
th, td { text-align: left; padding: 8px 14px; border-bottom: 1px solid #e5e7eb; }
`;

function layout(user, title, body, script) {
  const nav = user
    ? `<nav aria-label='Main'>
  <a href='/'>Dashboard</a>
  <a href='/tasks'>Tasks</a>
  ${user.role === 'admin' ? `<a href='/admin/users'>Users</a>` : ''}
  <form method='post' action='/logout'><button type='submit'>Sign out</button></form>
</nav>`
    : '';
  return `<!doctype html>
<html lang='en'>
<head>
<meta charset='utf-8'>
<meta name='viewport' content='width=device-width, initial-scale=1'>
<title>${escapeHtml(title)} - TaskGuard</title>
<style>${STYLE}</style>
</head>
<body>
${nav}
<main>
${body}
</main>
${script ? `<script>${script}</script>` : ''}
</body>
</html>`;
}

function loginPage(error) {
  return layout(
    null,
    'Sign in',
    `<h1>Sign in to TaskGuard</h1>
${error ? `<p class='error' role='alert'>${escapeHtml(error)}</p>` : ''}
<form method='post' action='/login' class='stack'>
  <label for='email'>Email</label>
  <input id='email' name='email' type='email' required autocomplete='username'>
  <label for='password'>Password</label>
  <input id='password' name='password' type='password' required autocomplete='current-password'>
  <button type='submit'>Sign in</button>
</form>`
  );
}

function dashboardPage(user) {
  return layout(
    user,
    'Dashboard',
    `<h1>Dashboard</h1>
<p>Signed in as ${escapeHtml(user.email)} (${escapeHtml(user.role)}).</p>
<p class='meta'>${tasks.length} task(s) are stored in the app.</p>`
  );
}

function usersPage(user) {
  const rows = Object.entries(USERS)
    .map(([email, account]) => `<tr><td>${escapeHtml(email)}</td><td>${escapeHtml(account.role)}</td></tr>`)
    .join('');
  return layout(
    user,
    'Users',
    `<h1>Users</h1>
<table>
<thead><tr><th>Email</th><th>Role</th></tr></thead>
<tbody>${rows}</tbody>
</table>`
  );
}

function deniedPage(user) {
  return layout(user, 'Access denied', `<h1>Access denied</h1>
<p>You do not have permission to view this page.</p>`);
}

// The browser script of the Tasks page (plain DOM code, no libraries)
const TASKS_SCRIPT = String.raw`
(function () {
  var area = document.getElementById('list-area');
  var form = document.getElementById('task-form');
  var message = document.getElementById('form-message');
  var latest = 0;

  function el(tag, text, attrs) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    return node;
  }

  function clear() {
    while (area.firstChild) area.removeChild(area.firstChild);
  }

  function showLoading() {
    clear();
    area.appendChild(el('p', 'Loading tasks...'));
  }

  function showError() {
    clear();
    var box = el('div', '', { role: 'alert' });
    box.appendChild(el('p', 'Could not load tasks.'));
    var retry = el('button', 'Try again', { type: 'button' });
    retry.addEventListener('click', function () { load(false); });
    box.appendChild(retry);
    area.appendChild(box);
  }

  function renderTask(task) {
    var item = el('li', '', { 'data-id': String(task.id) });
    if (task.done) item.className = 'done';
    item.appendChild(el('span', task.title, { class: 'title', 'data-testid': 'task-title' }));
    item.appendChild(el('span', task.priority + ' priority, due ' + (task.dueDate || 'no date'), { class: 'meta' }));
    if (task.description) item.appendChild(el('span', task.description, { class: 'meta' }));

    var label = el('label');
    var box = el('input', '', { type: 'checkbox' });
    box.checked = Boolean(task.done);
    label.appendChild(box);
    label.appendChild(document.createTextNode(' Done'));
    box.addEventListener('change', function () {
      var wanted = box.checked;
      fetch('/api/tasks/' + task.id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: wanted })
      }).then(function (res) {
        if (!res.ok) throw new Error('PATCH failed');
        item.className = wanted ? 'done' : '';
      }).catch(function () { box.checked = !wanted; });
    });
    item.appendChild(label);

    var remove = el('button', 'Delete', { type: 'button' });
    remove.addEventListener('click', function () {
      fetch('/api/tasks/' + task.id, { method: 'DELETE' }).then(function (res) {
        if (res.ok) load(true);
      });
    });
    item.appendChild(remove);
    return item;
  }

  function render(list) {
    clear();
    if (list.length === 0) {
      area.appendChild(el('p', 'No tasks yet'));
      return;
    }
    var ul = el('ul', '', { 'aria-label': 'Tasks' });
    list.forEach(function (task) { ul.appendChild(renderTask(task)); });
    area.appendChild(ul);
  }

  // quiet = true reloads the list without showing Loading tasks
  function load(quiet) {
    var mine = ++latest;
    if (!quiet) showLoading();
    return fetch('/api/tasks')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (list) { if (mine === latest) render(list); })
      .catch(function () { if (mine === latest) showError(); });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    message.textContent = '';
    var body = {
      title: document.getElementById('task-title').value.trim(),
      description: document.getElementById('task-description').value.trim(),
      priority: document.getElementById('task-priority').value,
      dueDate: document.getElementById('task-due').value
    };
    fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) throw new Error('POST failed');
      form.reset();
      return load(true);
    }).catch(function () {
      message.textContent = 'The task could not be added.';
    });
  });

  load(false);
})();
`;

function tasksPage(user) {
  return layout(
    user,
    'Tasks',
    `<h1>Tasks</h1>
<form id='task-form' class='stack'>
  <label for='task-title'>Task title</label>
  <input id='task-title' name='title' type='text' required>
  <label for='task-description'>Description</label>
  <input id='task-description' name='description' type='text'>
  <label for='task-priority'>Priority</label>
  <select id='task-priority' name='priority'>
    <option value='low'>Low</option>
    <option value='medium' selected>Medium</option>
    <option value='high'>High</option>
  </select>
  <label for='task-due'>Due date</label>
  <input id='task-due' name='dueDate' type='date'>
  <button type='submit'>Add task</button>
</form>
<p id='form-message' class='meta'></p>
<section id='list-area' aria-live='polite'></section>`,
    TASKS_SCRIPT
  );
}

// ---------- API ----------

async function handleApi(req, res, path, user) {
  if (!user) return sendJson(res, 401, { error: 'Not signed in' });
  const parts = path.split('/').filter(Boolean); // ['api', 'tasks', id?]
  if (parts[1] !== 'tasks' || parts.length > 3) return sendJson(res, 404, { error: 'Not found' });
  const idPart = parts[2];

  if (!idPart) {
    if (req.method === 'GET') return sendJson(res, 200, tasks);
    if (req.method === 'POST') {
      const input = await readJson(req);
      if (!input) return sendJson(res, 400, { error: 'Invalid JSON' });
      const title = typeof input.title === 'string' ? input.title.trim() : '';
      if (!title || title.length > 200) {
        return sendJson(res, 400, { error: 'Title is required (1 to 200 characters)' });
      }
      const priority = input.priority === undefined ? 'medium' : input.priority;
      if (!PRIORITIES.includes(priority)) {
        return sendJson(res, 400, { error: 'Priority must be low, medium or high' });
      }
      const task = {
        id: nextId++,
        title,
        description: typeof input.description === 'string' ? input.description : '',
        priority,
        dueDate: typeof input.dueDate === 'string' ? input.dueDate : '',
        done: false,
      };
      tasks.push(task);
      return sendJson(res, 201, task);
    }
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const id = Number(idPart);
  const task = tasks.find((item) => item.id === id);
  if (!task) return sendJson(res, 404, { error: 'Task not found' });

  if (req.method === 'GET') return sendJson(res, 200, task);
  if (req.method === 'PATCH') {
    const input = await readJson(req);
    if (!input) return sendJson(res, 400, { error: 'Invalid JSON' });
    if (typeof input.done === 'boolean') task.done = input.done;
    return sendJson(res, 200, task);
  }
  if (req.method === 'DELETE') {
    tasks = tasks.filter((item) => item.id !== id);
    res.writeHead(204, { 'Cache-Control': 'no-store' });
    return res.end();
  }
  return sendJson(res, 405, { error: 'Method not allowed' });
}

// ---------- server ----------

async function handleLogin(req, res) {
  const form = new URLSearchParams(await readBody(req));
  const email = String(form.get('email') || '').trim().toLowerCase();
  const account = Object.prototype.hasOwnProperty.call(USERS, email) ? USERS[email] : null;
  if (!account || account.password !== form.get('password')) {
    return sendHtml(res, 401, loginPage('Invalid email or password'));
  }
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, { email, role: account.role });
  return redirect(res, '/', { 'Set-Cookie': `session=${token}; Path=/; HttpOnly; SameSite=Lax` });
}

const server = http.createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    const user = currentUser(req);

    if (path === '/health') return send(res, 200, 'text/plain', 'ok');
    if (path === '/favicon.ico') {
      res.writeHead(204);
      return res.end();
    }
    if (path.startsWith('/api/')) return await handleApi(req, res, path, user);

    if (path === '/login') {
      if (req.method === 'POST') return await handleLogin(req, res);
      if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
      return user ? redirect(res, '/') : sendHtml(res, 200, loginPage(''));
    }

    if (path === '/logout' && req.method === 'POST') {
      const token = parseCookies(req.headers.cookie).session;
      if (token) sessions.delete(token);
      return redirect(res, '/login', { 'Set-Cookie': 'session=; Path=/; HttpOnly; Max-Age=0' });
    }

    if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
    if (!user) return redirect(res, '/login');

    if (path === '/') return sendHtml(res, 200, dashboardPage(user));
    if (path === '/tasks') return sendHtml(res, 200, tasksPage(user));
    if (path === '/admin/users') {
      const isAdministrator = user.role === 'admin';
      return isAdministrator ? sendHtml(res, 200, usersPage(user)) : sendHtml(res, 403, deniedPage(user));
    }
    return sendHtml(res, 404, layout(user, 'Not found', '<h1>Page not found</h1>'));
  } catch (error) {
    console.error(error);
    if (!res.headersSent) sendJson(res, 500, { error: 'Internal Server Error' });
    else res.end();
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TaskGuard practice app listening on port ${PORT}`);
});

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
