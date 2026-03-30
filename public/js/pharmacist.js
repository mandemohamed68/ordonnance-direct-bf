// ============================================
// pharmacist.js – Dashboard Pharmacien
// ============================================

async function renderPharmacistDashboard(user, settings) {
  const page = document.getElementById('page-pharmacist');
  if (!page) return;
  page.innerHTML = `
    <div class="dash-layout">
      <aside class="dash-sidebar" id="pharmacist-sidebar">
        <nav class="sidebar-nav">
          <button class="nav-item active" onclick="pharmacistTab('home',this)"><i data-lucide="home"></i> Accueil</button>
          <button class="nav-item" onclick="pharmacistTab('orders',this)"><i data-lucide="package"></i> Commandes</button>
          <button class="nav-item" onclick="pharmacistTab('prescriptions',this)"><i data-lucide="file-text"></i> Ordonnances</button>
          <button class="nav-item" onclick="pharmacistTab('wallet',this)"><i data-lucide="wallet"></i> Portefeuille</button>
          <button class="nav-item" onclick="pharmacistTab('profile',this)"><i data-lucide="user"></i> Profil</button>
        </nav>
      </aside>
      <div class="dash-main" id="pharmacist-main">
        <div id="pharmacist-content"></div>
      </div>
    </div>`;
  lucide.createIcons();
  pharmacistTab('home', document.querySelector('#pharmacist-sidebar .nav-item'));
}

async function pharmacistTab(tab, btn) {
  document.querySelectorAll('#pharmacist-sidebar .nav-item').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const content = document.getElementById('pharmacist-content');
  if (!content) return;
  content.innerHTML = `<div class="loading-box"><div class="spinner"></div></div>`;
  const user = window._currentProfile;
  switch(tab) {
    case 'home':          await renderPharmacistHome(user, content); break;
    case 'orders':        await renderPharmacistOrders(user, content); break;
    case 'prescriptions': await renderPharmacistPrescriptions(user, content); break;
    case 'wallet':        await renderPatientWallet(user, content); break;
    case 'profile':       await renderPharmacistProfile(user, content); break;
    default: content.innerHTML = '<p>Page introuvable</p>';
  }
  lucide.createIcons();
}

async function renderPharmacistHome(user, el) {
  let orders = [], prescriptions = [];
  try { orders = await Orders.getAll(); } catch(e) {}
  try { prescriptions = await Prescriptions.getAll(); } catch(e) {}

  const pending    = orders.filter(o => o.status === 'pending').length;
  const processing = orders.filter(o => o.status === 'processing').length;
  const delivered  = orders.filter(o => o.status === 'delivered').length;
  const revenue    = orders.filter(o => o.paymentStatus === 'paid').reduce((s,o) => s + (o.subtotal||0), 0);

  el.innerHTML = `
    <div class="dash-header">
      <div>
        <h1>Tableau de bord Pharmacien</h1>
        <p class="dash-subtitle">Bienvenue, ${esc(user.name)}</p>
      </div>
      <div class="on-duty-toggle">
        <span>Statut de garde :</span>
        <label class="toggle-switch">
          <input type="checkbox" id="duty-toggle" ${user.isOnDuty ? 'checked' : ''}
            onchange="toggleDutyStatus(this.checked)"/>
          <span class="toggle-slider"></span>
        </label>
        <span id="duty-label" class="badge ${user.isOnDuty ? 'badge-success' : 'badge-default'}">
          ${user.isOnDuty ? 'De garde' : 'Hors garde'}
        </span>
      </div>
    </div>
    <div class="stats-row">
      <div class="stat-card stat-amber">
        <div class="stat-icon"><i data-lucide="clock"></i></div>
        <div class="stat-val">${pending}</div>
        <div class="stat-label">En attente</div>
      </div>
      <div class="stat-card stat-blue">
        <div class="stat-icon"><i data-lucide="package"></i></div>
        <div class="stat-val">${processing}</div>
        <div class="stat-label">En préparation</div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-icon"><i data-lucide="check-circle"></i></div>
        <div class="stat-val">${delivered}</div>
        <div class="stat-label">Livrées</div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-icon"><i data-lucide="trending-up"></i></div>
        <div class="stat-val">${fmtMoney(revenue)}</div>
        <div class="stat-label">Chiffre d'affaires</div>
      </div>
    </div>
    ${pending > 0 ? `
      <div class="section-card">
        <h2 class="section-title">⚡ Nouvelles commandes</h2>
        ${orders.filter(o => o.status === 'pending').slice(0,5).map(o => renderOrderRow(o)).join('')}
      </div>` : ''}
    ${prescriptions.filter(p => p.status === 'pending').length > 0 ? `
      <div class="section-card">
        <h2 class="section-title">📋 Ordonnances en attente</h2>
        ${prescriptions.filter(p => p.status === 'pending').slice(0,3).map(p => `
          <div class="order-row">
            <div class="order-icon"><i data-lucide="file-text"></i></div>
            <div class="order-info">
              <div class="order-name">${esc(p.patientName)}</div>
              <div class="order-date">${fmtDate(p.createdAt)}</div>
            </div>
            <span class="badge ${prescStatusClass(p.status)}">${prescStatusLabel(p.status)}</span>
          </div>`).join('')}
      </div>` : ''}`;
}

function renderOrderRow(o) {
  return `
    <div class="order-row clickable" onclick="pharmacistViewOrder('${o.id}')">
      <div class="order-icon"><i data-lucide="package"></i></div>
      <div class="order-info">
        <div class="order-name">${esc(o.patientName)} – ${esc(o.patientPhone||'')}</div>
        <div class="order-date">${fmtDateTime(o.createdAt)}</div>
      </div>
      <div class="order-right">
        <span class="badge ${orderStatusClass(o.status)}">${orderStatusLabel(o.status)}</span>
        <div class="order-amount">${fmtMoney(o.totalAmount)}</div>
      </div>
    </div>`;
}

async function toggleDutyStatus(isOnDuty) {
  const user = window._currentProfile;
  const label = document.getElementById('duty-label');
  try {
    if (user.pharmacyId) {
      await Pharmacies.update(user.pharmacyId, { isOnDuty });
    }
    window._currentProfile.isOnDuty = isOnDuty;
    if (label) {
      label.textContent = isOnDuty ? 'De garde' : 'Hors garde';
      label.className = `badge ${isOnDuty ? 'badge-success' : 'badge-default'}`;
    }
    toast(isOnDuty ? 'Vous êtes maintenant de garde.' : 'Vous êtes hors garde.', 'info');
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function renderPharmacistOrders(user, el) {
  let orders = [];
  try { orders = await Orders.getAll(); } catch(e) {}
  const statuses = ['all','pending','processing','ready_for_delivery','delivered','cancelled'];
  let activeFilter = 'all';

  const render = (filter) => {
    activeFilter = filter;
    const list = filter === 'all' ? orders : orders.filter(o => o.status === filter);
    const container = document.getElementById('orders-container');
    if (!container) return;
    container.innerHTML = list.length === 0 ? '<div class="empty-mini">Aucune commande</div>' :
      list.map(o => `
        <div class="order-card clickable" onclick="pharmacistViewOrder('${o.id}')">
          <div class="order-card-header">
            <div>
              <div class="order-card-title">${esc(o.patientName)} – ${esc(o.patientPhone||'')}</div>
              <div class="order-card-date">${fmtDateTime(o.createdAt)}</div>
            </div>
            <span class="badge ${orderStatusClass(o.status)}">${orderStatusLabel(o.status)}</span>
          </div>
          <div class="order-card-body">
            <div class="order-detail"><i data-lucide="map-pin"></i> ${esc(o.patientAddress||'—')}</div>
            <div class="order-detail"><i data-lucide="credit-card"></i> ${paymentMethodLabel(o.paymentMethod)}</div>
          </div>
          <div class="order-card-footer">
            <span class="order-total">${fmtMoney(o.totalAmount)}</span>
            ${renderOrderActions(o)}
          </div>
        </div>`).join('');
    lucide.createIcons({ nodes: [container] });
  };

  el.innerHTML = `
    <div class="dash-header"><h1>Commandes</h1></div>
    <div class="filter-tabs">
      ${statuses.map(s => `<button class="filter-tab ${s==='all'?'active':''}" onclick="pharmacistFilterOrders('${s}',this)">${s==='all'?'Toutes':orderStatusLabel(s)}</button>`).join('')}
    </div>
    <div id="orders-container"></div>`;

  window._pharmacistFilterOrders = (s, btn) => {
    document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render(s);
  };
  window.pharmacistFilterOrders = window._pharmacistFilterOrders;

  render('all');
  lucide.createIcons();
}

function renderOrderActions(o) {
  const actions = {
    pending:             `<button class="btn-primary btn-sm" onclick="event.stopPropagation(); pharmacistUpdateOrder('${o.id}','processing')"><i data-lucide="check"></i> Confirmer</button>`,
    processing:          `<button class="btn-primary btn-sm" onclick="event.stopPropagation(); pharmacistUpdateOrder('${o.id}','ready_for_delivery')"><i data-lucide="package-check"></i> Prête</button>`,
    ready_for_delivery:  `<span class="badge badge-info">En attente livreur</span>`,
    in_delivery:         `<span class="badge badge-primary">En livraison</span>`,
  };
  return actions[o.status] || '';
}

async function pharmacistUpdateOrder(orderId, newStatus) {
  try {
    await Orders.update(orderId, { status: newStatus });
    toast(`Commande mise à jour : ${orderStatusLabel(newStatus)}`, 'success');
    pharmacistTab('orders', document.querySelectorAll('#pharmacist-sidebar .nav-item')[1]);
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function pharmacistViewOrder(orderId) {
  try {
    const order = await Orders.getById(orderId);
    const html = `
      <div class="modal-overlay" id="modal-pharm-order" style="display:flex;" onclick="closeModalOverlay(event,'modal-pharm-order')">
        <div class="modal-box modal-large">
          <div class="modal-header">
            <h3>Commande #${order.id.slice(0,8)}</h3>
            <button class="modal-close" onclick="hideModal('modal-pharm-order')"><i data-lucide="x"></i></button>
          </div>
          <div class="modal-body">
            <div class="detail-row"><span>Patient</span><strong>${esc(order.patientName)}</strong></div>
            <div class="detail-row"><span>Téléphone</span><strong>${esc(order.patientPhone||'—')}</strong></div>
            <div class="detail-row"><span>Adresse</span><strong>${esc(order.patientAddress||'—')}</strong></div>
            <div class="detail-row"><span>Statut</span><span class="badge ${orderStatusClass(order.status)}">${orderStatusLabel(order.status)}</span></div>
            <div class="detail-row"><span>Paiement</span><strong>${paymentMethodLabel(order.paymentMethod)}</strong></div>
            ${order.notes ? `<div class="detail-row"><span>Notes</span><strong>${esc(order.notes)}</strong></div>` : ''}
            <hr style="margin:1rem 0;"/>
            ${order.items?.length ? `
              <h4>Médicaments commandés</h4>
              ${order.items.map(it => `
                <div class="detail-row">
                  <span>${esc(it.name)} ×${it.quantity}</span>
                  <strong>${fmtMoney(it.total||it.unitPrice*it.quantity||0)}</strong>
                </div>`).join('')}
              <hr style="margin:1rem 0;"/>` : '<p style="color:var(--slate-400);">Selon ordonnance</p><hr style="margin:1rem 0;"/>'}
            <div class="detail-row"><span>Sous-total</span><strong>${fmtMoney(order.subtotal||0)}</strong></div>
            <div class="detail-row"><span>Livraison</span><strong>${fmtMoney(order.deliveryFee||0)}</strong></div>
            <div class="detail-row total-row"><span>Total</span><strong class="text-primary">${fmtMoney(order.totalAmount||0)}</strong></div>
            <div class="modal-footer">
              <button class="btn-outline" onclick="hideModal('modal-pharm-order')">Fermer</button>
              ${order.status === 'pending' ? `<button class="btn-primary" onclick="pharmacistUpdateOrder('${order.id}','processing'); hideModal('modal-pharm-order')"><i data-lucide="check"></i> Confirmer</button>` : ''}
              ${order.status === 'processing' ? `<button class="btn-primary" onclick="pharmacistUpdateOrder('${order.id}','ready_for_delivery'); hideModal('modal-pharm-order')"><i data-lucide="package-check"></i> Marquer prête</button>` : ''}
              ${order.status === 'pending' || order.status === 'processing' ? `<button class="btn-danger btn-sm" onclick="pharmacistUpdateOrder('${order.id}','rejected'); hideModal('modal-pharm-order')"><i data-lucide="x-circle"></i> Rejeter</button>` : ''}
            </div>
          </div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
    lucide.createIcons();
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function renderPharmacistPrescriptions(user, el) {
  let list = [];
  try { list = await Prescriptions.getAll(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header"><h1>Ordonnances reçues</h1></div>
    ${list.length === 0 ? '<div class="empty-state"><div class="empty-icon"><i data-lucide="file-text"></i></div><h3>Aucune ordonnance</h3></div>' :
      `<div class="presc-grid">
        ${list.map(p => `
          <div class="presc-card">
            <div class="presc-header">
              <span class="badge ${prescStatusClass(p.status)}">${prescStatusLabel(p.status)}</span>
              <span class="presc-date">${fmtDate(p.createdAt)}</span>
            </div>
            <div class="presc-body">
              <div class="order-name">${esc(p.patientName)}</div>
              ${p.imageUrl ? `<img src="${p.imageUrl}" class="presc-img" alt="Ordonnance" onerror="this.style.display='none'"/>` : ''}
              ${p.extractedData?.medications?.length ? `
                <ul class="med-list">
                  ${p.extractedData.medications.slice(0,3).map(m => `<li><i data-lucide="pill"></i> ${esc(m.name)}</li>`).join('')}
                </ul>` : ''}
              ${p.status === 'pending' ? `
                <button class="btn-primary w-full mt-2" onclick="pharmacistHandlePrescription('${p.id}')">
                  <i data-lucide="check-circle"></i> Traiter
                </button>` : ''}
            </div>
          </div>`).join('')}
      </div>`}`;
  lucide.createIcons();
}

async function pharmacistHandlePrescription(prescId) {
  try {
    await Prescriptions.update(prescId, { status: 'processing' });
    toast('Ordonnance prise en charge.', 'success');
    await renderPharmacistPrescriptions(window._currentProfile, document.getElementById('pharmacist-content'));
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function renderPharmacistProfile(user, el) {
  let pharmacy = null;
  if (user.pharmacyId) {
    try { pharmacy = await Pharmacies.getById(user.pharmacyId); } catch(e) {}
  }
  el.innerHTML = `
    <div class="dash-header"><h1>Mon Profil Pharmacien</h1></div>
    <div class="profile-card">
      <div class="profile-avatar">
        <div class="avatar-placeholder">${(user.name||'?')[0].toUpperCase()}</div>
      </div>
      <div class="profile-info">
        <h2>${esc(user.name)}</h2>
        <p class="badge badge-info">Pharmacien</p>
        <p>${esc(user.email)}</p>
      </div>
    </div>
    ${pharmacy ? `
    <div class="section-card">
      <h2 class="section-title">Ma Pharmacie</h2>
      <div class="detail-row"><span>Nom</span><strong>${esc(pharmacy.name)}</strong></div>
      <div class="detail-row"><span>Adresse</span><strong>${esc(pharmacy.address)}</strong></div>
      <div class="detail-row"><span>Téléphone</span><strong>${esc(pharmacy.phone)}</strong></div>
      <div class="detail-row"><span>Numéro de licence</span><strong>${esc(pharmacy.licenseNumber)}</strong></div>
      <div class="detail-row"><span>Statut</span><span class="badge ${pharmacy.status==='active'?'badge-success':'badge-warning'}">${statusLabel(pharmacy.status)}</span></div>
    </div>` : '<div class="info-banner"><i data-lucide="alert-triangle"></i><div><strong>Aucune pharmacie associée.</strong> Contactez l\'administrateur.</div></div>'}
    <div class="section-card">
      <h2 class="section-title">Modifier mon profil</h2>
      <form onsubmit="event.preventDefault(); savePatientProfile();" novalidate>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Nom</label>
            <div class="input-icon-wrap"><i data-lucide="user"></i>
              <input class="form-control" id="profile-name" value="${esc(user.name)}"/>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Téléphone</label>
            <div class="input-icon-wrap"><i data-lucide="phone"></i>
              <input class="form-control" id="profile-phone" value="${esc(user.phone||'')}"/>
            </div>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Adresse</label>
          <div class="input-icon-wrap"><i data-lucide="map-pin"></i>
            <input class="form-control" id="profile-address" value="${esc(user.address||'')}"/>
          </div>
        </div>
        <button type="submit" class="btn-primary"><i data-lucide="save"></i> Enregistrer</button>
      </form>
    </div>`;
  lucide.createIcons();
}
