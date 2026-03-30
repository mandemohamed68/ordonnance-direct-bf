// ============================================
// delivery.js – Dashboard Livreur
// ============================================

async function renderDeliveryDashboard(user, settings) {
  const page = document.getElementById('page-delivery');
  if (!page) return;
  page.innerHTML = `
    <div class="dash-layout">
      <aside class="dash-sidebar" id="delivery-sidebar">
        <nav class="sidebar-nav">
          <button class="nav-item active" onclick="deliveryTab('home',this)"><i data-lucide="home"></i> Accueil</button>
          <button class="nav-item" onclick="deliveryTab('available',this)"><i data-lucide="map-pin"></i> Disponibles</button>
          <button class="nav-item" onclick="deliveryTab('my-orders',this)"><i data-lucide="package"></i> Mes livraisons</button>
          <button class="nav-item" onclick="deliveryTab('wallet',this)"><i data-lucide="wallet"></i> Gains</button>
          <button class="nav-item" onclick="deliveryTab('profile',this)"><i data-lucide="user"></i> Profil</button>
        </nav>
      </aside>
      <div class="dash-main" id="delivery-main">
        <div id="delivery-content"></div>
      </div>
    </div>`;
  lucide.createIcons();
  deliveryTab('home', document.querySelector('#delivery-sidebar .nav-item'));
}

async function deliveryTab(tab, btn) {
  document.querySelectorAll('#delivery-sidebar .nav-item').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const content = document.getElementById('delivery-content');
  if (!content) return;
  content.innerHTML = `<div class="loading-box"><div class="spinner"></div></div>`;
  const user = window._currentProfile;
  switch(tab) {
    case 'home':      await renderDeliveryHome(user, content); break;
    case 'available': await renderDeliveryAvailable(user, content); break;
    case 'my-orders': await renderDeliveryMyOrders(user, content); break;
    case 'wallet':    await renderPatientWallet(user, content); break;
    case 'profile':   await renderDeliveryProfile(user, content); break;
    default: content.innerHTML = '<p>Page introuvable</p>';
  }
  lucide.createIcons();
}

async function renderDeliveryHome(user, el) {
  let orders = [];
  try { orders = await Orders.getAll(); } catch(e) {}
  const myOrders    = orders.filter(o => o.deliveryPersonId === user.id);
  const active      = myOrders.filter(o => ['picked_up','in_delivery'].includes(o.status));
  const completed   = myOrders.filter(o => o.status === 'delivered');
  const available   = orders.filter(o => o.status === 'ready_for_delivery');
  const totalEarned = completed.reduce((s,o) => s + (o.deliveryFee||0), 0);

  el.innerHTML = `
    <div class="dash-header">
      <div>
        <h1>Espace Livreur</h1>
        <p class="dash-subtitle">Bonjour, ${esc(user.name.split(' ')[0])}</p>
      </div>
      <div class="on-duty-toggle">
        <span>Disponible :</span>
        <label class="toggle-switch">
          <input type="checkbox" id="avail-toggle" ${user.isAvailable !== false ? 'checked' : ''}
            onchange="toggleDeliveryAvailability(this.checked)"/>
          <span class="toggle-slider"></span>
        </label>
        <span id="avail-label" class="badge ${user.isAvailable !== false ? 'badge-success' : 'badge-default'}">
          ${user.isAvailable !== false ? 'Disponible' : 'Indisponible'}
        </span>
      </div>
    </div>
    <div class="stats-row">
      <div class="stat-card stat-amber">
        <div class="stat-icon"><i data-lucide="map-pin"></i></div>
        <div class="stat-val">${available.length}</div>
        <div class="stat-label">À récupérer</div>
      </div>
      <div class="stat-card stat-blue">
        <div class="stat-icon"><i data-lucide="truck"></i></div>
        <div class="stat-val">${active.length}</div>
        <div class="stat-label">En cours</div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-icon"><i data-lucide="check-circle"></i></div>
        <div class="stat-val">${completed.length}</div>
        <div class="stat-label">Livrées</div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-icon"><i data-lucide="wallet"></i></div>
        <div class="stat-val">${fmtMoney(totalEarned)}</div>
        <div class="stat-label">Gains totaux</div>
      </div>
    </div>
    ${active.length > 0 ? `
      <div class="section-card">
        <h2 class="section-title">🚗 Livraisons en cours</h2>
        ${active.map(o => renderDeliveryOrderRow(o, true)).join('')}
      </div>` : ''}
    ${available.length > 0 ? `
      <div class="section-card">
        <h2 class="section-title">📦 Commandes disponibles (${available.length})</h2>
        ${available.slice(0,3).map(o => renderDeliveryOrderRow(o, false)).join('')}
        ${available.length > 3 ? `<button class="btn-outline w-full mt-2" onclick="deliveryTab('available', document.querySelectorAll('#delivery-sidebar .nav-item')[1])">Voir toutes les commandes</button>` : ''}
      </div>` : ''}`;
}

function renderDeliveryOrderRow(o, isActive) {
  return `
    <div class="order-row">
      <div class="order-icon"><i data-lucide="${isActive ? 'truck' : 'package'}"></i></div>
      <div class="order-info">
        <div class="order-name">${esc(o.pharmacyName)} → ${esc(o.patientName)}</div>
        <div class="order-date"><i data-lucide="map-pin" style="width:12px;height:12px;"></i> ${esc(o.patientAddress||'—')}</div>
      </div>
      <div class="order-right">
        <div class="order-amount">${fmtMoney(o.deliveryFee||0)}</div>
        ${isActive
          ? `<button class="btn-primary btn-sm" onclick="deliveryComplete('${o.id}')"><i data-lucide="check-circle"></i> Livré</button>`
          : `<button class="btn-primary btn-sm" onclick="deliveryAccept('${o.id}')"><i data-lucide="truck"></i> Accepter</button>`}
      </div>
    </div>`;
}

async function toggleDeliveryAvailability(available) {
  try {
    await Users.update({ isAvailable: available });
    window._currentProfile.isAvailable = available;
    const label = document.getElementById('avail-label');
    if (label) {
      label.textContent = available ? 'Disponible' : 'Indisponible';
      label.className = `badge ${available ? 'badge-success' : 'badge-default'}`;
    }
    toast(available ? 'Vous êtes disponible pour des livraisons.' : 'Vous êtes indisponible.', 'info');
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function renderDeliveryAvailable(user, el) {
  let orders = [];
  try { orders = await Orders.getAll(); } catch(e) {}
  const available = orders.filter(o => o.status === 'ready_for_delivery');
  el.innerHTML = `
    <div class="dash-header"><h1>Commandes disponibles</h1>
      <span class="badge badge-amber">${available.length} disponibles</span>
    </div>
    ${available.length === 0 ? `
      <div class="empty-state">
        <div class="empty-icon"><i data-lucide="package"></i></div>
        <h3>Aucune commande disponible</h3>
        <p>Revenez plus tard pour de nouvelles livraisons.</p>
      </div>` :
      available.map(o => `
        <div class="order-card">
          <div class="order-card-header">
            <div>
              <div class="order-card-title">${esc(o.pharmacyName)}</div>
              <div class="order-card-date">${fmtDateTime(o.createdAt)}</div>
            </div>
            <span class="badge badge-amber">${fmtMoney(o.deliveryFee||0)}</span>
          </div>
          <div class="order-card-body">
            <div class="order-detail"><i data-lucide="map-pin"></i> Livraison : ${esc(o.patientAddress||'—')}</div>
            <div class="order-detail"><i data-lucide="user"></i> ${esc(o.patientName)} · ${esc(o.patientPhone||'')}</div>
          </div>
          <div class="order-card-footer">
            <button class="btn-primary" onclick="deliveryAccept('${o.id}')">
              <i data-lucide="truck"></i> Accepter cette livraison
            </button>
          </div>
        </div>`).join('')}`;
  lucide.createIcons();
}

async function deliveryAccept(orderId) {
  const user = window._currentProfile;
  try {
    await Orders.update(orderId, {
      deliveryPersonId:   user.id,
      deliveryPersonName: user.name,
      status:             'picked_up'
    });
    toast('Livraison acceptée ! Allez récupérer la commande.', 'success');
    deliveryTab('available', document.querySelectorAll('#delivery-sidebar .nav-item')[1]);
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function deliveryComplete(orderId) {
  try {
    await Orders.update(orderId, { status: 'delivered', paymentStatus: 'paid' });
    // Add delivery fee to wallet
    const order = await Orders.getById(orderId);
    await Wallet.topup(order.deliveryFee || 1000, 'system');
    toast('Livraison confirmée ! Vos gains ont été crédités.', 'success');
    deliveryTab('my-orders', document.querySelectorAll('#delivery-sidebar .nav-item')[2]);
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function renderDeliveryMyOrders(user, el) {
  let orders = [];
  try { orders = await Orders.getAll(); } catch(e) {}
  const mine = orders.filter(o => o.deliveryPersonId === user.id);
  el.innerHTML = `
    <div class="dash-header"><h1>Mes Livraisons</h1></div>
    ${mine.length === 0 ? `
      <div class="empty-state">
        <div class="empty-icon"><i data-lucide="truck"></i></div>
        <h3>Aucune livraison</h3>
        <p>Vous n'avez pas encore effectué de livraison.</p>
      </div>` :
      mine.map(o => `
        <div class="order-card">
          <div class="order-card-header">
            <div>
              <div class="order-card-title">${esc(o.pharmacyName)} → ${esc(o.patientName)}</div>
              <div class="order-card-date">${fmtDateTime(o.createdAt)}</div>
            </div>
            <span class="badge ${orderStatusClass(o.status)}">${orderStatusLabel(o.status)}</span>
          </div>
          <div class="order-card-body">
            <div class="order-detail"><i data-lucide="map-pin"></i> ${esc(o.patientAddress||'—')}</div>
          </div>
          <div class="order-card-footer">
            <span class="order-total">+${fmtMoney(o.deliveryFee||0)}</span>
            ${o.status === 'picked_up' || o.status === 'in_delivery' ? `
              <button class="btn-primary btn-sm" onclick="deliveryComplete('${o.id}')">
                <i data-lucide="check-circle"></i> Confirmer livraison
              </button>` : ''}
          </div>
        </div>`).join('')}`;
  lucide.createIcons();
}

async function renderDeliveryProfile(user, el) {
  el.innerHTML = `
    <div class="dash-header"><h1>Mon Profil Livreur</h1></div>
    <div class="profile-card">
      <div class="profile-avatar">
        <div class="avatar-placeholder">${(user.name||'?')[0].toUpperCase()}</div>
      </div>
      <div class="profile-info">
        <h2>${esc(user.name)}</h2>
        <p class="badge badge-amber">Livreur</p>
        <p>${esc(user.email)}</p>
      </div>
    </div>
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
