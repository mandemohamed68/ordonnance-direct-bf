// ============================================
// app.js – Routage principal & Auth
// Ordonnance Direct (sans Firebase)
// ============================================

window._currentUser     = null;
window._currentProfile  = null;
window._currentSettings = null;

// ============================================
// BOOT
// ============================================
window.addEventListener('DOMContentLoaded', async () => {
  lucide.createIcons();
  document.getElementById('loading-screen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';

  // Load settings
  try {
    window._currentSettings = await Settings.get();
  } catch(e) {
    console.warn('Settings load error:', e.message);
    window._currentSettings = {};
  }

  // Check maintenance
  if (window._currentSettings?.maintenanceMode) {
    document.getElementById('loading-screen').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    const mMsg = document.getElementById('maintenance-msg');
    if (mMsg) mMsg.textContent = window._currentSettings.maintenanceMessage || 'Maintenance en cours.';
    showPage('page-maintenance');
    showHeader(false);
    return;
  }

  // Auto-login from token
  if (Auth.isLoggedIn()) {
    try {
      const user = await Users.me();
      window._currentProfile = user;
      window._currentUser    = user;
      setCachedUser(user);
      onLoggedIn(user);
    } catch(e) {
      Auth.logout();
      showLogin();
    }
  } else {
    showLogin();
  }
});

// ============================================
// SHOW LOGIN
// ============================================
function showLogin() {
  document.getElementById('loading-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  showHeader(false);
  showSupportFab(false);
  showPage('page-login');
  switchAuthTab('login');
  lucide.createIcons();
}

// ============================================
// AFTER LOGIN
// ============================================
function onLoggedIn(user) {
  document.getElementById('loading-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  window._currentProfile = user;
  window._currentUser    = user;

  // Update header
  updateHeaderUser(user);
  showHeader(true);
  showSupportFab(user.role !== 'admin' && user.role !== 'super-admin');

  // Show switch-role for admin
  const btnSwitch = document.getElementById('btn-switch-role');
  if (btnSwitch) btnSwitch.style.display = (user.role === 'admin' || user.role === 'super-admin') ? 'inline-flex' : 'none';

  // Load notifications
  loadNotifications();

  // Route
  routeToRole(user);
}

// ============================================
// ROUTE
// ============================================
function routeToRole(user) {
  const map = {
    patient:      () => renderPatientDashboard(user, window._currentSettings),
    pharmacist:   () => renderPharmacistDashboard(user, window._currentSettings),
    delivery:     () => renderDeliveryDashboard(user, window._currentSettings),
    admin:        () => renderAdminDashboard(user, window._currentSettings),
    'super-admin':() => renderAdminDashboard(user, window._currentSettings),
  };
  const fn = map[user.role];
  if (fn) {
    const pageMap = { patient:'page-patient', pharmacist:'page-pharmacist', delivery:'page-delivery', admin:'page-admin', 'super-admin':'page-admin' };
    showPage(pageMap[user.role] || 'page-role');
    fn();
  } else {
    renderRoleSelection(user);
    showPage('page-role');
  }
}

// ============================================
// HEADER USER INFO
// ============================================
function updateHeaderUser(user) {
  const el = document.getElementById('header-user');
  if (!el || !user) return;
  el.innerHTML = `
    <span class="user-name">${esc(user.name || user.email)}</span>
    <span class="user-role">${roleLabel(user.role)}</span>
  `;
}

// ============================================
// ROLE SELECTION (new user without role)
// ============================================
function renderRoleSelection(user) {
  const roles = [
    { role:'patient',    icon:'user',         label:'Patient',     desc:'Commander mes médicaments.',         gradient:'linear-gradient(135deg,#10b981,#0d9488)' },
    { role:'pharmacist', icon:'package',       label:'Pharmacien',  desc:'Gérer mon officine.',                gradient:'linear-gradient(135deg,#3b82f6,#4338ca)' },
    { role:'delivery',   icon:'truck',         label:'Livreur',     desc:'Effectuer des livraisons.',          gradient:'linear-gradient(135deg,#f59e0b,#ea580c)' },
  ];
  if (user.role === 'admin' || user.role === 'super-admin') {
    roles.push({ role:'admin', icon:'shield-check', label:'Admin', desc:'Gestion plateforme.', gradient:'linear-gradient(135deg,#334155,#0f172a)' });
  }
  const container = document.getElementById('role-cards');
  if (!container) return;
  container.innerHTML = roles.map((r,i) => `
    <div class="role-card" onclick="changeRole('${r.role}')" style="animation-delay:${i*0.08}s">
      <div class="role-card-icon" style="background:${r.gradient}"><i data-lucide="${r.icon}"></i></div>
      <h3>${r.label}</h3><p>${r.desc}</p>
      <div class="role-card-action">Continuer <i data-lucide="chevron-right"></i></div>
    </div>`).join('');
  lucide.createIcons();
}

async function changeRole(role) {
  try {
    const updated = await Users.update({ role });
    window._currentProfile = updated;
    window._currentUser    = updated;
    setCachedUser(updated);
    onLoggedIn(updated);
  } catch(e) {
    toast('Erreur changement de rôle: ' + e.message, 'error');
  }
}

// ============================================
// AUTH HANDLERS
// ============================================

async function handleEmailLogin() {
  const emailEl    = document.getElementById('login-email');
  const passwordEl = document.getElementById('login-password');
  const btn        = document.getElementById('btn-email-login');

  const email    = emailEl?.value?.trim();
  const password = passwordEl?.value;

  if (!email)    { toast('Veuillez entrer votre adresse email.', 'error'); emailEl?.focus(); return; }
  if (!password) { toast('Veuillez entrer votre mot de passe.', 'error'); passwordEl?.focus(); return; }
  if (!isValidEmail(email)) { toast('Adresse email invalide.', 'error'); emailEl?.focus(); return; }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span style="display:inline-block;width:16px;height:16px;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:rotating .7s linear infinite;vertical-align:middle;margin-right:.4rem;"></span> Connexion...';
  }

  try {
    const user = await Auth.login(email, password);
    toast(`Bienvenue, ${user.name} !`, 'success');
    onLoggedIn(user);
  } catch(e) {
    const msg = e.message || 'Connexion échouée. Vérifiez vos identifiants.';
    toast(msg, 'error');
    console.error('[Login error]', msg);
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="log-in"></i> Se connecter';
      lucide.createIcons({ nodes: [btn] });
    }
    // Highlight password field on wrong credentials
    if (msg.includes('incorrect') || msg.includes('mot de passe')) {
      passwordEl?.select();
    }
  }
}

async function handleEmailRegister() {
  const name     = document.getElementById('reg-name')?.value?.trim();
  const email    = document.getElementById('reg-email')?.value?.trim();
  const password = document.getElementById('reg-password')?.value;
  const password2= document.getElementById('reg-password2')?.value;
  const phone    = document.getElementById('reg-phone')?.value?.trim();
  const role     = document.getElementById('reg-role')?.value || 'patient';
  const btn      = document.getElementById('btn-email-register');

  if (!name || !email || !password) { toast('Remplissez tous les champs obligatoires.', 'error'); return; }
  if (!isValidEmail(email)) { toast('Email invalide.', 'error'); return; }
  if (password.length < 6)  { toast('Mot de passe trop court (min. 6 car.).', 'error'); return; }
  if (password !== password2) { toast('Les mots de passe ne correspondent pas.', 'error'); return; }

  btn.disabled = true;
  btn.innerHTML = '<span class="spin" style="display:inline-block;width:16px;height:16px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;animation:rotating .6s linear infinite;"></span> Création...';

  try {
    const user = await Auth.register(name, email, password, phone, role);
    toast('Compte créé ! Bienvenue sur Ordonnance Direct.', 'success');
    onLoggedIn(user);
  } catch(e) {
    toast(e.message || 'Erreur inscription', 'error');
    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="user-plus"></i> Créer mon compte';
    lucide.createIcons({ nodes: [btn] });
  }
}

async function handleForgotPassword() {
  const email = (document.getElementById('reset-email') || document.getElementById('login-email'))?.value?.trim();
  if (!email) { toast('Entrez votre email.', 'error'); return; }
  if (!isValidEmail(email)) { toast('Email invalide.', 'error'); return; }
  try {
    await Auth.resetPassword(email);
    toast('Email de réinitialisation envoyé (vérifiez votre boîte mail).', 'success');
    hideModal('modal-reset');
  } catch(e) {
    toast(e.message || 'Erreur', 'error');
  }
}

function handleLogout() {
  Auth.logout();
  window._currentUser    = null;
  window._currentProfile = null;
  showLogin();
  toast('Déconnexion réussie.', 'info');
}

function handleSwitchRole() {
  if (!window._currentProfile) return;
  renderRoleSelection(window._currentProfile);
  showHeader(true);
  updateHeaderUser(window._currentProfile);
  showPage('page-role');
}

// ============================================
// NOTIFICATIONS
// ============================================
async function loadNotifications() {
  try {
    const notifs = await Notifications.getAll();
    const unread = notifs.filter(n => !n.read).length;
    updateNotifBadge(unread);
  } catch(e) {}
}

// Close notif panel on outside click
document.addEventListener('click', (e) => {
  const panel  = document.getElementById('notif-panel');
  const btn    = document.getElementById('btn-notif');
  if (panel && panel.style.display !== 'none' && !panel.contains(e.target) && !btn?.contains(e.target)) {
    panel.style.display = 'none';
  }
});
