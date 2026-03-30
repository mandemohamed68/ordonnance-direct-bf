// ============================================
// utils.js – Fonctions utilitaires
// Ordonnance Direct
// ============================================

// ---- Toast ----
function toast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const icons = { success:'check-circle', error:'alert-circle', info:'info', warning:'alert-triangle' };
  el.innerHTML = `<i data-lucide="${icons[type]||'info'}" style="width:16px;height:16px;flex-shrink:0;"></i>
    <span>${esc(message)}</span>
    <span class="toast-close" onclick="this.parentElement.remove()">✕</span>`;
  container.appendChild(el);
  lucide.createIcons({ nodes: [el] });
  setTimeout(() => el.remove(), duration);
}

// ---- Escape HTML ----
function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ---- Email validation ----
function isValidEmail(e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

// ---- Format date ----
function fmtDate(d) {
  if (!d) return '—';
  const dt = d instanceof Date ? d : new Date(d);
  return isNaN(dt) ? '—' : dt.toLocaleDateString('fr-FR', { day:'2-digit', month:'short', year:'numeric' });
}
function fmtDateTime(d) {
  if (!d) return '—';
  const dt = new Date(d);
  return isNaN(dt) ? '—' : dt.toLocaleString('fr-FR', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

// ---- Format money ----
function fmtMoney(n) {
  return (Number(n)||0).toLocaleString('fr-FR') + ' FCFA';
}

// ---- Show / hide page ----
function showPage(pageId) {
  const pages = ['page-login','page-role','page-patient','page-pharmacist','page-delivery','page-admin','page-maintenance'];
  pages.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === pageId ? 'block' : 'none';
  });
  if (window.lucide) lucide.createIcons();
}

// ---- Header ----
function showHeader(v) {
  const h = document.getElementById('main-header');
  if (h) h.style.display = v ? 'block' : 'none';
}

// ---- Support FAB ----
function showSupportFab(v) {
  const el = document.getElementById('support-fab');
  if (el) el.style.display = v ? 'block' : 'none';
}

// ---- Toggle password ----
function togglePass(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.type = input.type === 'password' ? 'text' : 'password';
  btn.innerHTML = input.type === 'password' ? '<i data-lucide="eye"></i>' : '<i data-lucide="eye-off"></i>';
  lucide.createIcons({ nodes: [btn] });
}

// ---- Auth tab switch ----
function switchAuthTab(tab) {
  document.getElementById('auth-login-form').style.display    = tab === 'login'    ? 'block' : 'none';
  document.getElementById('auth-register-form').style.display = tab === 'register' ? 'block' : 'none';
  document.getElementById('tab-login').classList.toggle('active',    tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  lucide.createIcons();
}

// ---- Modal helpers ----
function showModal(id) {
  const el = document.getElementById(id);
  if (el) { el.style.display = 'flex'; lucide.createIcons(); }
}
function hideModal(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}
function closeModalOverlay(event, id) {
  if (event.target === event.currentTarget) hideModal(id);
}

// ---- Status labels / badges ----
function orderStatusLabel(s) {
  const map = { pending:'En attente', confirmed:'Confirmée', processing:'En préparation', ready_for_delivery:'Prête', picked_up:'Récupérée', in_delivery:'En livraison', delivered:'Livrée', cancelled:'Annulée', rejected:'Rejetée' };
  return map[s] || s;
}
function orderStatusClass(s) {
  const map = { pending:'badge-warning', confirmed:'badge-info', processing:'badge-info', ready_for_delivery:'badge-info', picked_up:'badge-primary', in_delivery:'badge-primary', delivered:'badge-success', cancelled:'badge-danger', rejected:'badge-danger' };
  return map[s] || 'badge-default';
}
function prescStatusLabel(s) {
  const map = { pending:'En attente', processing:'En cours', completed:'Complétée', rejected:'Rejetée' };
  return map[s] || s;
}
function prescStatusClass(s) {
  const map = { pending:'badge-warning', processing:'badge-info', completed:'badge-success', rejected:'badge-danger' };
  return map[s] || 'badge-default';
}
function paymentMethodLabel(m) {
  const map = { orange_money:'Orange Money', moov_money:'Moov Money', telecel_cash:'Telecel Cash', cash:'Espèces', wallet:'Portefeuille' };
  return map[m] || m;
}
function roleLabel(r) {
  const map = { patient:'Patient', pharmacist:'Pharmacien', delivery:'Livreur', admin:'Administrateur', 'super-admin':'Super Admin' };
  return map[r] || r;
}
function statusLabel(s) {
  const map = { active:'Actif', suspended:'Suspendu', pending:'En attente' };
  return map[s] || s;
}

// ---- Fill demo credentials ----
function fillDemo(email, password) {
  const emailEl = document.getElementById('login-email');
  const passEl  = document.getElementById('login-password');
  if (emailEl) emailEl.value = email;
  if (passEl)  passEl.value  = password;
  switchAuthTab('login');
  toast('Identifiants remplis. Cliquez sur "Se connecter".', 'info');
}

// ---- Go home ----
function goHome() {
  const role = window._currentProfile?.role;
  if (!role) return;
  const map = { patient:'page-patient', pharmacist:'page-pharmacist', delivery:'page-delivery', admin:'page-admin', 'super-admin':'page-admin' };
  if (map[role]) showPage(map[role]);
}

// ---- Notification badge ----
function updateNotifBadge(count) {
  const badge = document.getElementById('notif-badge');
  if (!badge) return;
  badge.style.display = count > 0 ? 'flex' : 'none';
  badge.textContent = count > 9 ? '9+' : count;
}

// ---- Toggle notif panel ----
async function toggleNotifPanel() {
  const panel = document.getElementById('notif-panel');
  if (!panel) return;
  const isVisible = panel.style.display !== 'none';
  if (isVisible) { panel.style.display = 'none'; return; }
  panel.style.display = 'block';
  panel.innerHTML = '<div style="padding:1rem;text-align:center;color:var(--slate-400)"><div class="spinner" style="margin:auto;width:24px;height:24px;border-width:3px;"></div></div>';
  try {
    const notifs = await Notifications.getAll();
    if (!notifs.length) {
      panel.innerHTML = '<div class="notif-empty"><i data-lucide="bell-off"></i><p>Aucune notification</p></div>';
    } else {
      panel.innerHTML = `
        <div class="notif-header">
          <span>Notifications</span>
          <button onclick="markAllNotifRead()" class="link-btn" style="font-size:.8rem;">Tout lire</button>
        </div>
        ${notifs.slice(0,8).map(n => `
          <div class="notif-item ${n.read?'':'notif-unread'}" onclick="markNotifRead('${n.id}',this)">
            <div class="notif-icon"><i data-lucide="${n.type==='order'?'package':n.type==='payment'?'credit-card':'bell'}"></i></div>
            <div>
              <div class="notif-title">${esc(n.title)}</div>
              <div class="notif-msg">${esc(n.message)}</div>
              <div class="notif-time">${fmtDateTime(n.createdAt)}</div>
            </div>
          </div>`).join('')}`;
    }
    lucide.createIcons({ nodes: [panel] });
  } catch(e) {
    panel.innerHTML = '<div class="notif-empty"><p>Erreur de chargement</p></div>';
  }
}

async function markNotifRead(id, el) {
  try {
    await Notifications.markRead(id);
    el?.classList.remove('notif-unread');
  } catch(e) {}
}

async function markAllNotifRead() {
  try {
    await Notifications.markAllRead();
    document.querySelectorAll('.notif-item').forEach(el => el.classList.remove('notif-unread'));
    updateNotifBadge(0);
    hideModal('notif-panel');
  } catch(e) {}
}

// ---- Support ----
function toggleSupport() {
  const panel = document.getElementById('support-chat-panel');
  if (!panel) return;
  const show = panel.style.display === 'none' || panel.style.display === '';
  panel.style.display = show ? 'flex' : 'none';
  if (show) { panel.style.flexDirection = 'column'; loadSupportMessages(); }
}

async function loadSupportMessages() {
  const container = document.getElementById('support-messages');
  if (!container) return;
  try {
    const msgs = await Support.getMessages();
    container.innerHTML = '<div class="msg-bubble msg-agent">Bonjour ! Comment puis-je vous aider ?</div>';
    msgs.forEach(m => {
      container.innerHTML += `<div class="msg-bubble ${m.isAdmin ? 'msg-agent' : 'msg-user'}">${esc(m.text)}</div>`;
    });
    container.scrollTop = container.scrollHeight;
  } catch(e) { console.warn('Support load error:', e.message); }
}

async function sendSupportMessage() {
  const input = document.getElementById('support-input');
  const text = input?.value?.trim();
  if (!text) return;
  input.value = '';
  try {
    const msg = await Support.send(text);
    const container = document.getElementById('support-messages');
    if (container) {
      container.innerHTML += `<div class="msg-bubble msg-user">${esc(msg.text)}</div>`;
      container.scrollTop = container.scrollHeight;
    }
  } catch(e) {
    toast('Erreur envoi message', 'error');
  }
}

// ---- Show forgot modal ----
function showForgotModal() {
  const email = document.getElementById('login-email')?.value || '';
  const resetEl = document.getElementById('reset-email');
  if (resetEl && email) resetEl.value = email;
  showModal('modal-reset');
}
