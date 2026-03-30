// ============================================
// admin.js – Dashboard Administrateur
// ============================================

async function renderAdminDashboard(user, settings) {
  const page = document.getElementById('page-admin');
  if (!page) return;
  page.innerHTML = `
    <div class="dash-layout">
      <aside class="dash-sidebar" id="admin-sidebar">
        <nav class="sidebar-nav">
          <button class="nav-item active" onclick="adminTab('home',this)"><i data-lucide="bar-chart-3"></i> Tableau de bord</button>
          <button class="nav-item" onclick="adminTab('users',this)"><i data-lucide="users"></i> Utilisateurs</button>
          <button class="nav-item" onclick="adminTab('orders',this)"><i data-lucide="package"></i> Commandes</button>
          <button class="nav-item" onclick="adminTab('pharmacies',this)"><i data-lucide="cross"></i> Pharmacies</button>
          <button class="nav-item" onclick="adminTab('prescriptions',this)"><i data-lucide="file-text"></i> Ordonnances</button>
          <button class="nav-item" onclick="adminTab('withdrawals',this)"><i data-lucide="arrow-down-circle"></i> Retraits</button>
          <button class="nav-item" onclick="adminTab('support',this)"><i data-lucide="message-circle"></i> Support</button>
          <button class="nav-item" onclick="adminTab('settings',this)"><i data-lucide="settings"></i> Paramètres</button>
        </nav>
      </aside>
      <div class="dash-main" id="admin-main">
        <div id="admin-content"></div>
      </div>
    </div>`;
  lucide.createIcons();
  adminTab('home', document.querySelector('#admin-sidebar .nav-item'));
}

async function adminTab(tab, btn) {
  document.querySelectorAll('#admin-sidebar .nav-item').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const content = document.getElementById('admin-content');
  if (!content) return;
  content.innerHTML = `<div class="loading-box"><div class="spinner"></div></div>`;
  switch(tab) {
    case 'home':          await renderAdminHome(content); break;
    case 'users':         await renderAdminUsers(content); break;
    case 'orders':        await renderAdminOrders(content); break;
    case 'pharmacies':    await renderAdminPharmacies(content); break;
    case 'prescriptions': await renderAdminPrescriptions(content); break;
    case 'withdrawals':   await renderAdminWithdrawals(content); break;
    case 'support':       await renderAdminSupport(content); break;
    case 'settings':      await renderAdminSettings(content); break;
    default: content.innerHTML = '<p>Page introuvable</p>';
  }
  lucide.createIcons();
}

// ---- HOME ----
async function renderAdminHome(el) {
  let stats = {};
  try { stats = await StatsAPI.get(); } catch(e) { stats = {}; }
  el.innerHTML = `
    <div class="dash-header">
      <div>
        <h1>Tableau de bord Admin</h1>
        <p class="dash-subtitle">Vue d'ensemble de la plateforme</p>
      </div>
      <div style="font-size:.75rem;color:var(--slate-400);">${new Date().toLocaleString('fr-FR')}</div>
    </div>
    <div class="stats-row">
      <div class="stat-card stat-blue">
        <div class="stat-icon"><i data-lucide="users"></i></div>
        <div class="stat-val">${stats.totalUsers||0}</div>
        <div class="stat-label">Utilisateurs</div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-icon"><i data-lucide="package"></i></div>
        <div class="stat-val">${stats.totalOrders||0}</div>
        <div class="stat-label">Commandes totales</div>
      </div>
      <div class="stat-card stat-amber">
        <div class="stat-icon"><i data-lucide="trending-up"></i></div>
        <div class="stat-val">${fmtMoney(stats.totalRevenue||0)}</div>
        <div class="stat-label">Chiffre d'affaires</div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-icon"><i data-lucide="percent"></i></div>
        <div class="stat-val">${fmtMoney(stats.totalCommission||0)}</div>
        <div class="stat-label">Commissions</div>
      </div>
    </div>
    <div class="stats-row">
      <div class="stat-card stat-green">
        <div class="stat-icon"><i data-lucide="clock"></i></div>
        <div class="stat-val">${stats.ordersToday||0}</div>
        <div class="stat-label">Commandes aujourd'hui</div>
      </div>
      <div class="stat-card stat-amber">
        <div class="stat-icon"><i data-lucide="alert-circle"></i></div>
        <div class="stat-val">${stats.pendingOrders||0}</div>
        <div class="stat-label">En attente</div>
      </div>
      <div class="stat-card stat-blue">
        <div class="stat-icon"><i data-lucide="cross"></i></div>
        <div class="stat-val">${stats.activePharmacies||0}</div>
        <div class="stat-label">Pharmacies actives</div>
      </div>
      <div class="stat-card stat-red">
        <div class="stat-icon"><i data-lucide="arrow-down-circle"></i></div>
        <div class="stat-val">${stats.pendingWithdrawals||0}</div>
        <div class="stat-label">Retraits en attente</div>
      </div>
    </div>
    <div class="stats-row" style="grid-template-columns:repeat(3,1fr);">
      <div class="stat-card">
        <div class="stat-icon"><i data-lucide="user"></i></div>
        <div class="stat-val">${stats.totalPatients||0}</div>
        <div class="stat-label">Patients</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i data-lucide="package"></i></div>
        <div class="stat-val">${stats.totalPharmacists||0}</div>
        <div class="stat-label">Pharmaciens</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i data-lucide="truck"></i></div>
        <div class="stat-val">${stats.totalDelivery||0}</div>
        <div class="stat-label">Livreurs</div>
      </div>
    </div>`;
}

// ---- USERS ----
async function renderAdminUsers(el) {
  let users = [];
  try { users = await Users.getAll(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header">
      <h1>Gestion des Utilisateurs <span class="badge badge-info">${users.length}</span></h1>
      <button class="btn-primary" onclick="showAddUserModal()"><i data-lucide="user-plus"></i> Ajouter</button>
    </div>
    <div class="search-bar">
      <div class="input-icon-wrap">
        <i data-lucide="search"></i>
        <input class="form-control" id="user-search" type="text" placeholder="Rechercher..." oninput="filterUsers(this.value)"/>
      </div>
    </div>
    <div class="admin-table-wrap">
      <table class="admin-table" id="users-table">
        <thead>
          <tr>
            <th>Nom</th>
            <th>Email</th>
            <th>Rôle</th>
            <th>Statut</th>
            <th>Solde</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="users-tbody">
          ${users.map(u => `
            <tr data-name="${esc(u.name)}" data-email="${esc(u.email)}" data-role="${u.role}">
              <td><strong>${esc(u.name)}</strong></td>
              <td>${esc(u.email)}</td>
              <td><span class="badge badge-role-${u.role}">${roleLabel(u.role)}</span></td>
              <td><span class="badge ${u.status==='active'?'badge-success':'badge-danger'}">${statusLabel(u.status)}</span></td>
              <td>${fmtMoney(u.walletBalance||0)}</td>
              <td class="actions-cell">
                <button class="btn-ghost btn-sm" title="Modifier" onclick="adminEditUser('${u.id}')"><i data-lucide="edit-2"></i></button>
                <button class="btn-ghost btn-sm" title="${u.status==='active'?'Suspendre':'Activer'}"
                  onclick="adminToggleUser('${u.id}','${u.status==='active'?'suspended':'active'}')">
                  <i data-lucide="${u.status==='active'?'user-x':'user-check'}"></i>
                </button>
                <button class="btn-ghost btn-sm btn-danger-icon" title="Supprimer" onclick="adminDeleteUser('${u.id}','${esc(u.name)}')"><i data-lucide="trash-2"></i></button>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>

    <!-- Add User Modal -->
    <div id="modal-add-user" class="modal-overlay" style="display:none;" onclick="closeModalOverlay(event,'modal-add-user')">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Ajouter un utilisateur</h3>
          <button class="modal-close" onclick="hideModal('modal-add-user')"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); adminCreateUser();" novalidate>
            <div class="form-group"><label class="form-label">Nom *</label>
              <input class="form-control" id="new-user-name" type="text" required/>
            </div>
            <div class="form-group"><label class="form-label">Email *</label>
              <input class="form-control" id="new-user-email" type="email" required/>
            </div>
            <div class="form-group"><label class="form-label">Mot de passe *</label>
              <input class="form-control" id="new-user-pwd" type="password" placeholder="min. 6 car." required/>
            </div>
            <div class="form-group"><label class="form-label">Rôle</label>
              <select class="form-control" id="new-user-role">
                <option value="patient">Patient</option>
                <option value="pharmacist">Pharmacien</option>
                <option value="delivery">Livreur</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">Téléphone</label>
              <input class="form-control" id="new-user-phone" type="tel"/>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-outline" onclick="hideModal('modal-add-user')">Annuler</button>
              <button type="submit" class="btn-primary"><i data-lucide="user-plus"></i> Créer</button>
            </div>
          </form>
        </div>
      </div>
    </div>`;
  lucide.createIcons();
}

function filterUsers(q) {
  const rows = document.querySelectorAll('#users-tbody tr');
  const lower = q.toLowerCase();
  rows.forEach(r => {
    const name  = r.dataset.name?.toLowerCase() || '';
    const email = r.dataset.email?.toLowerCase() || '';
    const role  = r.dataset.role?.toLowerCase() || '';
    r.style.display = (!q || name.includes(lower) || email.includes(lower) || role.includes(lower)) ? '' : 'none';
  });
}

function showAddUserModal() { showModal('modal-add-user'); lucide.createIcons(); }

async function adminCreateUser() {
  const name  = document.getElementById('new-user-name')?.value?.trim();
  const email = document.getElementById('new-user-email')?.value?.trim();
  const pwd   = document.getElementById('new-user-pwd')?.value;
  const role  = document.getElementById('new-user-role')?.value;
  const phone = document.getElementById('new-user-phone')?.value?.trim();
  if (!name || !email || !pwd) { toast('Remplissez tous les champs requis.', 'error'); return; }
  try {
    await Users.create({ name, email, password: pwd, role, phone });
    toast('Utilisateur créé !', 'success');
    hideModal('modal-add-user');
    adminTab('users', document.querySelectorAll('#admin-sidebar .nav-item')[1]);
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function adminEditUser(userId) {
  let users = [];
  try { users = await Users.getAll(); } catch(e) {}
  const u = users.find(u => u.id === userId);
  if (!u) return;
  const html = `
    <div class="modal-overlay" id="modal-edit-user" style="display:flex;" onclick="closeModalOverlay(event,'modal-edit-user')">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Modifier ${esc(u.name)}</h3>
          <button class="modal-close" onclick="hideModal('modal-edit-user')"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); adminSaveUser('${u.id}');" novalidate>
            <div class="form-group"><label class="form-label">Nom</label>
              <input class="form-control" id="edit-user-name" value="${esc(u.name)}"/>
            </div>
            <div class="form-group"><label class="form-label">Email</label>
              <input class="form-control" id="edit-user-email" value="${esc(u.email)}" type="email"/>
            </div>
            <div class="form-group"><label class="form-label">Rôle</label>
              <select class="form-control" id="edit-user-role">
                <option value="patient" ${u.role==='patient'?'selected':''}>Patient</option>
                <option value="pharmacist" ${u.role==='pharmacist'?'selected':''}>Pharmacien</option>
                <option value="delivery" ${u.role==='delivery'?'selected':''}>Livreur</option>
                <option value="admin" ${u.role==='admin'?'selected':''}>Admin</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">Statut</label>
              <select class="form-control" id="edit-user-status">
                <option value="active" ${u.status==='active'?'selected':''}>Actif</option>
                <option value="suspended" ${u.status==='suspended'?'selected':''}>Suspendu</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">Téléphone</label>
              <input class="form-control" id="edit-user-phone" value="${esc(u.phone||'')}"/>
            </div>
            <div class="form-group"><label class="form-label">Solde (FCFA)</label>
              <input class="form-control" id="edit-user-balance" type="number" value="${u.walletBalance||0}"/>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-outline" onclick="hideModal('modal-edit-user')">Annuler</button>
              <button type="submit" class="btn-primary"><i data-lucide="save"></i> Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  lucide.createIcons();
}

async function adminSaveUser(userId) {
  const data = {
    name:          document.getElementById('edit-user-name')?.value?.trim(),
    email:         document.getElementById('edit-user-email')?.value?.trim(),
    role:          document.getElementById('edit-user-role')?.value,
    status:        document.getElementById('edit-user-status')?.value,
    phone:         document.getElementById('edit-user-phone')?.value?.trim(),
    walletBalance: Number(document.getElementById('edit-user-balance')?.value || 0),
  };
  try {
    await Users.updateUser(userId, data);
    toast('Utilisateur mis à jour !', 'success');
    hideModal('modal-edit-user');
    adminTab('users', document.querySelectorAll('#admin-sidebar .nav-item')[1]);
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function adminToggleUser(userId, newStatus) {
  try {
    await Users.updateUser(userId, { status: newStatus });
    toast(`Utilisateur ${newStatus === 'active' ? 'activé' : 'suspendu'}.`, 'success');
    adminTab('users', document.querySelectorAll('#admin-sidebar .nav-item')[1]);
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function adminDeleteUser(userId, name) {
  if (!confirm(`Supprimer l'utilisateur "${name}" ? Cette action est irréversible.`)) return;
  try {
    await Users.deleteUser(userId);
    toast('Utilisateur supprimé.', 'success');
    adminTab('users', document.querySelectorAll('#admin-sidebar .nav-item')[1]);
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

// ---- ORDERS ----
async function renderAdminOrders(el) {
  let orders = [];
  try { orders = await Orders.getAll(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header">
      <h1>Toutes les commandes <span class="badge badge-info">${orders.length}</span></h1>
    </div>
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr><th>ID</th><th>Patient</th><th>Pharmacie</th><th>Montant</th><th>Statut</th><th>Paiement</th><th>Date</th><th>Actions</th></tr>
        </thead>
        <tbody>
          ${orders.map(o => `
            <tr>
              <td style="font-family:monospace;font-size:.75rem;">#${o.id.slice(0,8)}</td>
              <td>${esc(o.patientName)}</td>
              <td>${esc(o.pharmacyName)}</td>
              <td>${fmtMoney(o.totalAmount)}</td>
              <td><span class="badge ${orderStatusClass(o.status)}">${orderStatusLabel(o.status)}</span></td>
              <td><span class="badge ${o.paymentStatus==='paid'?'badge-success':'badge-warning'}">${o.paymentStatus==='paid'?'Payé':'Attente'}</span></td>
              <td style="font-size:.75rem;">${fmtDate(o.createdAt)}</td>
              <td class="actions-cell">
                <select class="form-control" style="padding:.3rem;font-size:.75rem;min-width:120px;"
                  onchange="adminUpdateOrderStatus('${o.id}', this.value)">
                  ${['pending','confirmed','processing','ready_for_delivery','in_delivery','delivered','cancelled'].map(s =>
                    `<option value="${s}" ${o.status===s?'selected':''}>${orderStatusLabel(s)}</option>`
                  ).join('')}
                </select>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  lucide.createIcons();
}

async function adminUpdateOrderStatus(orderId, newStatus) {
  try {
    await Orders.update(orderId, { status: newStatus });
    toast('Statut mis à jour.', 'success');
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

// ---- PHARMACIES ----
async function renderAdminPharmacies(el) {
  let pharmacies = [];
  try { pharmacies = await Pharmacies.getAll(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header">
      <h1>Pharmacies <span class="badge badge-info">${pharmacies.length}</span></h1>
      <button class="btn-primary" onclick="showAddPharmacyModal()"><i data-lucide="plus"></i> Ajouter</button>
    </div>
    <div class="pharmacy-grid">
      ${pharmacies.map(p => `
        <div class="pharmacy-card">
          <div class="pharma-header">
            <div class="pharma-icon"><i data-lucide="cross"></i></div>
            <div>
              <div class="pharma-name">${esc(p.name)}</div>
              <div class="pharma-loc"><i data-lucide="map-pin"></i> ${esc(p.locality||p.address)}</div>
            </div>
            <span class="badge ${p.status==='active'?'badge-success':'badge-default'}">${statusLabel(p.status)}</span>
          </div>
          <div class="pharma-body">
            <div class="pharma-info"><i data-lucide="phone"></i> ${esc(p.phone)}</div>
            <div class="pharma-info"><i data-lucide="file-text"></i> Licence: ${esc(p.licenseNumber||'—')}</div>
            <div class="pharma-info"><i data-lucide="shield-check"></i> De garde: ${p.isOnDuty ? 'Oui' : 'Non'}</div>
          </div>
          <div class="pharma-actions">
            <button class="btn-ghost btn-sm" onclick="adminEditPharmacy('${p.id}')"><i data-lucide="edit-2"></i> Modifier</button>
            <button class="btn-ghost btn-sm" onclick="adminTogglePharmacy('${p.id}','${p.status==='active'?'inactive':'active'}')">
              <i data-lucide="${p.status==='active'?'pause':'play'}"></i> ${p.status==='active'?'Désactiver':'Activer'}
            </button>
            <button class="btn-ghost btn-sm btn-danger-icon" onclick="adminDeletePharmacy('${p.id}','${esc(p.name)}')">
              <i data-lucide="trash-2"></i> Supprimer
            </button>
          </div>
        </div>`).join('')}
    </div>

    <!-- Add Pharmacy Modal -->
    <div id="modal-add-pharmacy" class="modal-overlay" style="display:none;" onclick="closeModalOverlay(event,'modal-add-pharmacy')">
      <div class="modal-box modal-large">
        <div class="modal-header">
          <h3>Ajouter une pharmacie</h3>
          <button class="modal-close" onclick="hideModal('modal-add-pharmacy')"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); adminCreatePharmacy();" novalidate>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Nom *</label>
                <input class="form-control" id="np-name" required/>
              </div>
              <div class="form-group"><label class="form-label">Numéro de licence</label>
                <input class="form-control" id="np-license"/>
              </div>
            </div>
            <div class="form-group"><label class="form-label">Adresse *</label>
              <input class="form-control" id="np-address" required/>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Localité</label>
                <input class="form-control" id="np-locality"/>
              </div>
              <div class="form-group"><label class="form-label">Téléphone</label>
                <input class="form-control" id="np-phone" type="tel"/>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Latitude</label>
                <input class="form-control" id="np-lat" type="number" step="any" value="12.3647"/>
              </div>
              <div class="form-group"><label class="form-label">Longitude</label>
                <input class="form-control" id="np-lng" type="number" step="any" value="-1.5337"/>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-outline" onclick="hideModal('modal-add-pharmacy')">Annuler</button>
              <button type="submit" class="btn-primary"><i data-lucide="plus"></i> Ajouter</button>
            </div>
          </form>
        </div>
      </div>
    </div>`;
  lucide.createIcons();
}

function showAddPharmacyModal() { showModal('modal-add-pharmacy'); lucide.createIcons(); }

async function adminCreatePharmacy() {
  const name    = document.getElementById('np-name')?.value?.trim();
  const address = document.getElementById('np-address')?.value?.trim();
  if (!name || !address) { toast('Nom et adresse requis.', 'error'); return; }
  try {
    await Pharmacies.create({
      name, address,
      licenseNumber: document.getElementById('np-license')?.value?.trim(),
      locality:      document.getElementById('np-locality')?.value?.trim(),
      phone:         document.getElementById('np-phone')?.value?.trim(),
      location: {
        lat: parseFloat(document.getElementById('np-lat')?.value || 12.3647),
        lng: parseFloat(document.getElementById('np-lng')?.value || -1.5337)
      },
      status: 'active', isOnDuty: false
    });
    toast('Pharmacie ajoutée !', 'success');
    hideModal('modal-add-pharmacy');
    adminTab('pharmacies', document.querySelectorAll('#admin-sidebar .nav-item')[3]);
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function adminEditPharmacy(pharmaId) {
  let p;
  try { p = await Pharmacies.getById(pharmaId); } catch(e) { toast('Introuvable', 'error'); return; }
  const html = `
    <div class="modal-overlay" id="modal-edit-pharma" style="display:flex;" onclick="closeModalOverlay(event,'modal-edit-pharma')">
      <div class="modal-box modal-large">
        <div class="modal-header">
          <h3>Modifier ${esc(p.name)}</h3>
          <button class="modal-close" onclick="hideModal('modal-edit-pharma')"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); adminSavePharmacy('${p.id}');" novalidate>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Nom</label>
                <input class="form-control" id="ep-name" value="${esc(p.name)}"/>
              </div>
              <div class="form-group"><label class="form-label">Licence</label>
                <input class="form-control" id="ep-license" value="${esc(p.licenseNumber||'')}"/>
              </div>
            </div>
            <div class="form-group"><label class="form-label">Adresse</label>
              <input class="form-control" id="ep-address" value="${esc(p.address)}"/>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Localité</label>
                <input class="form-control" id="ep-locality" value="${esc(p.locality||'')}"/>
              </div>
              <div class="form-group"><label class="form-label">Téléphone</label>
                <input class="form-control" id="ep-phone" value="${esc(p.phone||'')}"/>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Statut</label>
                <select class="form-control" id="ep-status">
                  <option value="active" ${p.status==='active'?'selected':''}>Actif</option>
                  <option value="inactive" ${p.status==='inactive'?'selected':''}>Inactif</option>
                </select>
              </div>
              <div class="form-group"><label class="form-label">De garde</label>
                <select class="form-control" id="ep-duty">
                  <option value="true" ${p.isOnDuty?'selected':''}>Oui</option>
                  <option value="false" ${!p.isOnDuty?'selected':''}>Non</option>
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-outline" onclick="hideModal('modal-edit-pharma')">Annuler</button>
              <button type="submit" class="btn-primary"><i data-lucide="save"></i> Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  lucide.createIcons();
}

async function adminSavePharmacy(pharmaId) {
  try {
    await Pharmacies.update(pharmaId, {
      name:          document.getElementById('ep-name')?.value?.trim(),
      address:       document.getElementById('ep-address')?.value?.trim(),
      locality:      document.getElementById('ep-locality')?.value?.trim(),
      phone:         document.getElementById('ep-phone')?.value?.trim(),
      licenseNumber: document.getElementById('ep-license')?.value?.trim(),
      status:        document.getElementById('ep-status')?.value,
      isOnDuty:      document.getElementById('ep-duty')?.value === 'true',
    });
    toast('Pharmacie mise à jour !', 'success');
    hideModal('modal-edit-pharma');
    adminTab('pharmacies', document.querySelectorAll('#admin-sidebar .nav-item')[3]);
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function adminTogglePharmacy(pharmaId, newStatus) {
  try {
    await Pharmacies.update(pharmaId, { status: newStatus });
    toast('Pharmacie mise à jour.', 'success');
    adminTab('pharmacies', document.querySelectorAll('#admin-sidebar .nav-item')[3]);
  } catch(e) { toast('Erreur: ' + e.message, 'error'); }
}

async function adminDeletePharmacy(pharmaId, name) {
  if (!confirm(`Supprimer la pharmacie "${name}" ?`)) return;
  try {
    await Pharmacies.remove(pharmaId);
    toast('Pharmacie supprimée.', 'success');
    adminTab('pharmacies', document.querySelectorAll('#admin-sidebar .nav-item')[3]);
  } catch(e) { toast('Erreur: ' + e.message, 'error'); }
}

// ---- PRESCRIPTIONS ----
async function renderAdminPrescriptions(el) {
  let list = [];
  try { list = await Prescriptions.getAll(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header">
      <h1>Ordonnances <span class="badge badge-info">${list.length}</span></h1>
    </div>
    ${list.length === 0 ? '<div class="empty-mini">Aucune ordonnance</div>' :
      `<div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Patient</th><th>Type</th><th>Statut</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            ${list.map(p => `
              <tr>
                <td>${esc(p.patientName)}</td>
                <td>${p.requestType === 'full' ? 'Complète' : 'Partielle'}</td>
                <td><span class="badge ${prescStatusClass(p.status)}">${prescStatusLabel(p.status)}</span></td>
                <td style="font-size:.75rem;">${fmtDate(p.createdAt)}</td>
                <td class="actions-cell">
                  <select class="form-control" style="padding:.3rem;font-size:.75rem;min-width:130px;"
                    onchange="adminUpdatePrescStatus('${p.id}',this.value)">
                    ${['pending','processing','completed','rejected'].map(s =>
                      `<option value="${s}" ${p.status===s?'selected':''}>${prescStatusLabel(s)}</option>`).join('')}
                  </select>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`}`;
  lucide.createIcons();
}

async function adminUpdatePrescStatus(prescId, status) {
  try {
    await Prescriptions.update(prescId, { status });
    toast('Statut mis à jour.', 'success');
  } catch(e) { toast('Erreur: ' + e.message, 'error'); }
}

// ---- WITHDRAWALS ----
async function renderAdminWithdrawals(el) {
  let list = [];
  try { list = await Withdrawals.getAll(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header">
      <h1>Demandes de retrait <span class="badge badge-warning">${list.filter(w=>w.status==='pending').length} en attente</span></h1>
    </div>
    ${list.length === 0 ? '<div class="empty-mini">Aucune demande</div>' :
      `<div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Utilisateur</th><th>Montant</th><th>Moyen</th><th>Compte</th><th>Statut</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            ${list.map(w => `
              <tr>
                <td>${esc(w.userName)}</td>
                <td>${fmtMoney(w.amount)}</td>
                <td>${paymentMethodLabel(w.method)}</td>
                <td>${esc(w.accountNumber||'—')}</td>
                <td><span class="badge ${w.status==='approved'?'badge-success':w.status==='rejected'?'badge-danger':'badge-warning'}">${w.status==='approved'?'Approuvé':w.status==='rejected'?'Rejeté':'En attente'}</span></td>
                <td style="font-size:.75rem;">${fmtDate(w.createdAt)}</td>
                <td class="actions-cell">
                  ${w.status === 'pending' ? `
                    <button class="btn-primary btn-sm" onclick="adminApproveWithdrawal('${w.id}')"><i data-lucide="check"></i> Approuver</button>
                    <button class="btn-danger btn-sm" onclick="adminRejectWithdrawal('${w.id}')"><i data-lucide="x"></i> Rejeter</button>
                  ` : '—'}
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`}`;
  lucide.createIcons();
}

async function adminApproveWithdrawal(id) {
  try {
    await Withdrawals.update(id, { status: 'approved' });
    toast('Retrait approuvé.', 'success');
    adminTab('withdrawals', document.querySelectorAll('#admin-sidebar .nav-item')[5]);
  } catch(e) { toast('Erreur: ' + e.message, 'error'); }
}

async function adminRejectWithdrawal(id) {
  try {
    await Withdrawals.update(id, { status: 'rejected' });
    toast('Retrait rejeté.', 'success');
    adminTab('withdrawals', document.querySelectorAll('#admin-sidebar .nav-item')[5]);
  } catch(e) { toast('Erreur: ' + e.message, 'error'); }
}

// ---- SUPPORT ----
async function renderAdminSupport(el) {
  let msgs = [];
  try { msgs = await Support.getMessages(); } catch(e) {}
  const chats = {};
  msgs.forEach(m => {
    if (!chats[m.chatId]) chats[m.chatId] = { id: m.chatId, name: m.senderName, msgs: [] };
    chats[m.chatId].msgs.push(m);
  });
  const chatList = Object.values(chats);
  el.innerHTML = `
    <div class="dash-header"><h1>Support Client <span class="badge badge-info">${chatList.length}</span></h1></div>
    ${chatList.length === 0 ? '<div class="empty-mini">Aucune conversation</div>' :
      chatList.map(c => `
        <div class="section-card">
          <div class="chat-user-header">
            <strong>${esc(c.name)}</strong>
            <span class="badge badge-default">${c.msgs.length} message(s)</span>
          </div>
          <div class="support-messages" style="max-height:200px;overflow-y:auto;">
            ${c.msgs.map(m => `<div class="msg-bubble ${m.isAdmin?'msg-agent':'msg-user'}">${esc(m.text)}</div>`).join('')}
          </div>
          <form class="support-input-row mt-2" onsubmit="event.preventDefault(); adminSendReply('${c.id}',this);">
            <input type="text" placeholder="Répondre..." class="form-control" name="reply" autocomplete="off"/>
            <button type="submit" class="btn-primary btn-icon"><i data-lucide="send"></i></button>
          </form>
        </div>`).join('')}`;
  lucide.createIcons();
}

async function adminSendReply(chatId, form) {
  const text = form.reply?.value?.trim();
  if (!text) return;
  form.reply.value = '';
  try {
    await Support.send(text, chatId);
    toast('Réponse envoyée.', 'success');
    adminTab('support', document.querySelectorAll('#admin-sidebar .nav-item')[6]);
  } catch(e) { toast('Erreur: ' + e.message, 'error'); }
}

// ---- SETTINGS ----
async function renderAdminSettings(el) {
  let s = {};
  try { s = await Settings.get(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header"><h1>Paramètres de la plateforme</h1></div>
    <div class="section-card">
      <h2 class="section-title"><i data-lucide="truck"></i> Livraison</h2>
      <form onsubmit="event.preventDefault(); adminSaveSettings();" novalidate>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Frais de jour (FCFA)</label>
            <input class="form-control" id="s-day-fee" type="number" value="${s.dayDeliveryFee||1000}"/>
          </div>
          <div class="form-group"><label class="form-label">Frais de nuit (FCFA)</label>
            <input class="form-control" id="s-night-fee" type="number" value="${s.nightDeliveryFee||1500}"/>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Début nuit (heure)</label>
            <input class="form-control" id="s-night-start" type="number" min="0" max="23" value="${s.nightStartHour||20}"/>
          </div>
          <div class="form-group"><label class="form-label">Fin nuit (heure)</label>
            <input class="form-control" id="s-night-end" type="number" min="0" max="23" value="${s.nightEndHour||6}"/>
          </div>
        </div>
        <div class="form-group"><label class="form-label">Commission plateforme (%)</label>
          <input class="form-control" id="s-commission" type="number" min="0" max="100" value="${s.commissionPercentage||10}"/>
        </div>
        <hr style="margin:1.5rem 0;border-color:var(--slate-200);"/>
        <h2 class="section-title"><i data-lucide="phone"></i> Mobile Money</h2>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Numéro Orange Money</label>
            <input class="form-control" id="s-orange" value="${esc(s.orangeMoneyNumber||'')}"/>
          </div>
          <div class="form-group"><label class="form-label">Numéro Moov Money</label>
            <input class="form-control" id="s-moov" value="${esc(s.moovMoneyNumber||'')}"/>
          </div>
        </div>
        <div class="form-group"><label class="form-label">Numéro Telecel Cash</label>
          <input class="form-control" id="s-telecel" style="max-width:300px;" value="${esc(s.telecelNumber||'')}"/>
        </div>
        <hr style="margin:1.5rem 0;border-color:var(--slate-200);"/>
        <h2 class="section-title"><i data-lucide="power"></i> Maintenance</h2>
        <div class="form-row" style="align-items:center;">
          <label class="toggle-switch">
            <input type="checkbox" id="s-maintenance" ${s.maintenanceMode?'checked':''}/>
            <span class="toggle-slider"></span>
          </label>
          <label class="form-label" style="margin:0;">Mode maintenance</label>
        </div>
        <div class="form-group mt-4">
          <label class="form-label">Message de maintenance</label>
          <textarea class="form-control" id="s-maint-msg" rows="2">${esc(s.maintenanceMessage||'')}</textarea>
        </div>
        <button type="submit" class="btn-primary mt-4">
          <i data-lucide="save"></i> Enregistrer les paramètres
        </button>
      </form>
    </div>`;
  lucide.createIcons();
}

async function adminSaveSettings() {
  try {
    const settings = {
      dayDeliveryFee:       Number(document.getElementById('s-day-fee')?.value||1000),
      nightDeliveryFee:     Number(document.getElementById('s-night-fee')?.value||1500),
      nightStartHour:       Number(document.getElementById('s-night-start')?.value||20),
      nightEndHour:         Number(document.getElementById('s-night-end')?.value||6),
      commissionPercentage: Number(document.getElementById('s-commission')?.value||10),
      orangeMoneyNumber:    document.getElementById('s-orange')?.value?.trim(),
      moovMoneyNumber:      document.getElementById('s-moov')?.value?.trim(),
      telecelNumber:        document.getElementById('s-telecel')?.value?.trim(),
      maintenanceMode:      document.getElementById('s-maintenance')?.checked,
      maintenanceMessage:   document.getElementById('s-maint-msg')?.value?.trim(),
    };
    await Settings.update(settings);
    window._currentSettings = settings;
    toast('Paramètres enregistrés !', 'success');
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}
