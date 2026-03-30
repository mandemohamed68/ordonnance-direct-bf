// ============================================
// patient.js – Dashboard Patient
// ============================================

async function renderPatientDashboard(user, settings) {
  const page = document.getElementById('page-patient');
  if (!page) return;

  page.innerHTML = `
    <div class="dash-layout">
      <!-- Sidebar -->
      <aside class="dash-sidebar" id="patient-sidebar">
        <nav class="sidebar-nav">
          <button class="nav-item active" onclick="patientTab('home',this)">
            <i data-lucide="home"></i> Accueil
          </button>
          <button class="nav-item" onclick="patientTab('prescriptions',this)">
            <i data-lucide="file-text"></i> Mes Ordonnances
          </button>
          <button class="nav-item" onclick="patientTab('orders',this)">
            <i data-lucide="package"></i> Mes Commandes
          </button>
          <button class="nav-item" onclick="patientTab('pharmacies',this)">
            <i data-lucide="map-pin"></i> Pharmacies
          </button>
          <button class="nav-item" onclick="patientTab('wallet',this)">
            <i data-lucide="wallet"></i> Portefeuille
          </button>
          <button class="nav-item" onclick="patientTab('profile',this)">
            <i data-lucide="user"></i> Mon Profil
          </button>
        </nav>
      </aside>
      <!-- Main -->
      <div class="dash-main" id="patient-main">
        <div id="patient-content"></div>
      </div>
    </div>`;

  lucide.createIcons();
  patientTab('home', document.querySelector('#patient-sidebar .nav-item'));
}

async function patientTab(tab, btn) {
  // Update active nav
  document.querySelectorAll('#patient-sidebar .nav-item').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const content = document.getElementById('patient-content');
  if (!content) return;

  content.innerHTML = `<div class="loading-box"><div class="spinner"></div></div>`;

  const user = window._currentProfile;

  switch(tab) {
    case 'home':         await renderPatientHome(user, content); break;
    case 'prescriptions':await renderPatientPrescriptions(user, content); break;
    case 'orders':       await renderPatientOrders(user, content); break;
    case 'pharmacies':   await renderPatientPharmacies(user, content); break;
    case 'wallet':       await renderPatientWallet(user, content); break;
    case 'profile':      await renderPatientProfile(user, content); break;
    default: content.innerHTML = '<p>Page introuvable</p>';
  }
  lucide.createIcons();
}

// ---- HOME ----
async function renderPatientHome(user, el) {
  let orders = [], prescriptions = [];
  try { orders = await Orders.getAll(); } catch(e) {}
  try { prescriptions = await Prescriptions.getAll(); } catch(e) {}
  const pending = orders.filter(o => !['delivered','cancelled'].includes(o.status)).length;
  const settings = window._currentSettings || {};

  el.innerHTML = `
    <div class="dash-header">
      <div>
        <h1>Bonjour, ${esc(user.name.split(' ')[0])} 👋</h1>
        <p class="dash-subtitle">Que pouvons-nous faire pour vous aujourd'hui ?</p>
      </div>
    </div>
    <div class="stats-row">
      <div class="stat-card stat-green">
        <div class="stat-icon"><i data-lucide="file-text"></i></div>
        <div class="stat-val">${prescriptions.length}</div>
        <div class="stat-label">Ordonnances</div>
      </div>
      <div class="stat-card stat-blue">
        <div class="stat-icon"><i data-lucide="package"></i></div>
        <div class="stat-val">${orders.length}</div>
        <div class="stat-label">Commandes</div>
      </div>
      <div class="stat-card stat-amber">
        <div class="stat-icon"><i data-lucide="clock"></i></div>
        <div class="stat-val">${pending}</div>
        <div class="stat-label">En cours</div>
      </div>
      <div class="stat-card stat-purple">
        <div class="stat-icon"><i data-lucide="wallet"></i></div>
        <div class="stat-val">${fmtMoney(user.walletBalance)}</div>
        <div class="stat-label">Solde</div>
      </div>
    </div>

    <div class="quick-actions">
      <h2 class="section-title">Actions rapides</h2>
      <div class="quick-grid">
        <button class="quick-card quick-green" onclick="patientTab('prescriptions', document.querySelectorAll('#patient-sidebar .nav-item')[1])">
          <i data-lucide="upload"></i>
          <span>Envoyer une ordonnance</span>
        </button>
        <button class="quick-card quick-blue" onclick="patientTab('pharmacies', document.querySelectorAll('#patient-sidebar .nav-item')[3])">
          <i data-lucide="map-pin"></i>
          <span>Trouver une pharmacie</span>
        </button>
        <button class="quick-card quick-amber" onclick="patientTab('orders', document.querySelectorAll('#patient-sidebar .nav-item')[2])">
          <i data-lucide="package"></i>
          <span>Suivre ma commande</span>
        </button>
        <button class="quick-card quick-purple" onclick="patientTab('wallet', document.querySelectorAll('#patient-sidebar .nav-item')[4])">
          <i data-lucide="plus-circle"></i>
          <span>Recharger mon solde</span>
        </button>
      </div>
    </div>

    ${pending > 0 ? `
    <div class="section-card">
      <h2 class="section-title">Commandes en cours</h2>
      ${orders.filter(o => !['delivered','cancelled'].includes(o.status)).slice(0,3).map(o => `
        <div class="order-row" onclick="patientViewOrder('${o.id}')">
          <div class="order-icon"><i data-lucide="package"></i></div>
          <div class="order-info">
            <div class="order-name">${esc(o.pharmacyName)}</div>
            <div class="order-date">${fmtDate(o.createdAt)}</div>
          </div>
          <div class="order-right">
            <span class="badge ${orderStatusClass(o.status)}">${orderStatusLabel(o.status)}</span>
            <div class="order-amount">${fmtMoney(o.totalAmount)}</div>
          </div>
        </div>`).join('')}
    </div>` : ''}

    <div class="info-banner">
      <i data-lucide="info"></i>
      <div>
        <strong>Tarifs de livraison :</strong>
        Jour ${fmtMoney(settings.dayDeliveryFee||1000)} · Nuit ${fmtMoney(settings.nightDeliveryFee||1500)} (${settings.nightStartHour||20}h–${settings.nightEndHour||6}h)
      </div>
    </div>`;
}

// ---- PRESCRIPTIONS ----
async function renderPatientPrescriptions(user, el) {
  let list = [];
  try { list = await Prescriptions.getAll(); } catch(e) {}
  let pharmacies = [];
  try { pharmacies = await Pharmacies.getActive(); } catch(e) {}

  el.innerHTML = `
    <div class="dash-header">
      <h1>Mes Ordonnances</h1>
      <button class="btn-primary" onclick="showUploadModal()">
        <i data-lucide="upload"></i> Envoyer une ordonnance
      </button>
    </div>
    ${list.length === 0 ? `
      <div class="empty-state">
        <div class="empty-icon"><i data-lucide="file-text"></i></div>
        <h3>Aucune ordonnance</h3>
        <p>Envoyez votre première ordonnance pour commander vos médicaments.</p>
        <button class="btn-primary" onclick="showUploadModal()"><i data-lucide="upload"></i> Envoyer une ordonnance</button>
      </div>` : `
      <div class="presc-grid">
        ${list.map(p => `
          <div class="presc-card" onclick="patientViewPrescription('${p.id}')">
            <div class="presc-header">
              <span class="badge ${prescStatusClass(p.status)}">${prescStatusLabel(p.status)}</span>
              <span class="presc-date">${fmtDate(p.createdAt)}</span>
            </div>
            ${p.imageUrl ? `<img src="${p.imageUrl}" class="presc-img" alt="Ordonnance" onerror="this.style.display='none'"/>` : `<div class="presc-no-img"><i data-lucide="file-text"></i></div>`}
            <div class="presc-body">
              <div class="presc-type">${p.requestType === 'full' ? '✅ Complète' : '⚡ Partielle'}</div>
              ${p.extractedData?.medications?.length ? `
                <ul class="med-list">
                  ${p.extractedData.medications.slice(0,3).map(m => `<li><i data-lucide="pill"></i> ${esc(m.name)} ${m.dosage ? '– '+esc(m.dosage) : ''}</li>`).join('')}
                  ${p.extractedData.medications.length > 3 ? `<li class="more">+${p.extractedData.medications.length-3} autres...</li>` : ''}
                </ul>` : '<p class="text-muted">Médicaments à analyser...</p>'}
              ${p.status === 'pending' ? `
                <button class="btn-primary w-full mt-2" onclick="event.stopPropagation(); showOrderFromPrescription('${p.id}')">
                  <i data-lucide="shopping-cart"></i> Commander
                </button>` : ''}
            </div>
          </div>`).join('')}
      </div>`}

    <!-- Upload Modal -->
    <div id="modal-upload" class="modal-overlay" style="display:none;" onclick="closeModalOverlay(event,'modal-upload')">
      <div class="modal-box modal-large">
        <div class="modal-header">
          <h3><i data-lucide="upload"></i> Envoyer une ordonnance</h3>
          <button class="modal-close" onclick="hideModal('modal-upload')"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body">
          <form onsubmit="event.preventDefault(); submitPrescription();" novalidate>
            <div class="upload-zone" id="upload-zone" onclick="document.getElementById('presc-file').click()">
              <i data-lucide="image"></i>
              <p>Cliquez pour sélectionner une photo de votre ordonnance</p>
              <span class="upload-hint">JPG, PNG – Max 10 Mo</span>
              <input type="file" id="presc-file" accept="image/*" style="display:none;" onchange="previewPrescImg(this)"/>
            </div>
            <img id="presc-preview" src="" alt="" style="display:none;max-height:200px;width:100%;object-fit:contain;border-radius:.75rem;margin:.5rem 0;"/>
            <div class="form-group mt-4">
              <label class="form-label">Type de demande</label>
              <select class="form-control" id="presc-type">
                <option value="full">Ordonnance complète</option>
                <option value="partial">Médicaments spécifiques</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Notes (optionnel)</label>
              <textarea class="form-control" id="presc-notes" rows="2" placeholder="Informations supplémentaires..."></textarea>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-outline" onclick="hideModal('modal-upload')">Annuler</button>
              <button type="submit" class="btn-primary" id="btn-submit-presc">
                <i data-lucide="send"></i> Envoyer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Order from prescription modal -->
    <div id="modal-order" class="modal-overlay" style="display:none;" onclick="closeModalOverlay(event,'modal-order')">
      <div class="modal-box modal-large">
        <div class="modal-header">
          <h3><i data-lucide="shopping-cart"></i> Passer une commande</h3>
          <button class="modal-close" onclick="hideModal('modal-order')"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body" id="modal-order-body">
          <div class="form-group">
            <label class="form-label">Choisir une pharmacie</label>
            <select class="form-control" id="order-pharmacy">
              <option value="">-- Sélectionner --</option>
              ${pharmacies.map(p => `<option value="${p.id}" data-name="${esc(p.name)}">${esc(p.name)} – ${esc(p.locality||p.address)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Adresse de livraison</label>
            <div class="input-icon-wrap">
              <i data-lucide="map-pin"></i>
              <input class="form-control" id="order-address" type="text" value="${esc(user.address||'')}" placeholder="Votre adresse de livraison"/>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Mode de paiement</label>
            <div class="payment-methods" id="payment-methods-grid">
              <label class="payment-method-card selected" data-method="orange_money">
                <input type="radio" name="payment" value="orange_money" checked style="display:none;"/>
                <div class="pay-icon pay-orange">OM</div>
                <span>Orange Money</span>
              </label>
              <label class="payment-method-card" data-method="moov_money">
                <input type="radio" name="payment" value="moov_money" style="display:none;"/>
                <div class="pay-icon pay-blue">MM</div>
                <span>Moov Money</span>
              </label>
              <label class="payment-method-card" data-method="telecel_cash">
                <input type="radio" name="payment" value="telecel_cash" style="display:none;"/>
                <div class="pay-icon pay-red">TC</div>
                <span>Telecel Cash</span>
              </label>
              <label class="payment-method-card" data-method="cash">
                <input type="radio" name="payment" value="cash" style="display:none;"/>
                <div class="pay-icon pay-gray"><i data-lucide="banknote"></i></div>
                <span>Espèces</span>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-outline" onclick="hideModal('modal-order')">Annuler</button>
            <button class="btn-primary" id="btn-confirm-order" onclick="confirmPatientOrder()">
              <i data-lucide="check-circle"></i> Confirmer la commande
            </button>
          </div>
        </div>
      </div>
    </div>`;

  // Init payment method selector
  setTimeout(() => {
    document.querySelectorAll('.payment-method-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.payment-method-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        const radio = card.querySelector('input[type=radio]');
        if (radio) radio.checked = true;
      });
    });
    lucide.createIcons();
  }, 100);
}

function showUploadModal() { showModal('modal-upload'); lucide.createIcons(); }
function previewPrescImg(input) {
  const preview = document.getElementById('presc-preview');
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = e => { preview.src = e.target.result; preview.style.display = 'block'; };
    reader.readAsDataURL(input.files[0]);
  }
}

let _currentPrescId = null;
function showOrderFromPrescription(prescId) {
  _currentPrescId = prescId;
  showModal('modal-order');
  lucide.createIcons();
}

async function submitPrescription() {
  const file    = document.getElementById('presc-file').files[0];
  const type    = document.getElementById('presc-type').value;
  const notes   = document.getElementById('presc-notes').value.trim();
  const btn     = document.getElementById('btn-submit-presc');

  btn.disabled = true;
  btn.innerHTML = '<span class="spin" style="display:inline-block;width:14px;height:14px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;animation:rotating .6s linear infinite;"></span> Envoi...';

  try {
    const data = {
      requestType: type,
      notes,
      extractedData: JSON.stringify({ medications: [] }),
      imageUrl: ''
    };
    if (file) data._file = file;

    const presc = await Prescriptions.create(data);
    toast('Ordonnance envoyée avec succès !', 'success');
    hideModal('modal-upload');
    document.getElementById('presc-file').value = '';
    document.getElementById('presc-preview').style.display = 'none';
    await renderPatientPrescriptions(window._currentProfile, document.getElementById('patient-content'));
  } catch(e) {
    toast('Erreur envoi: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="send"></i> Envoyer';
    lucide.createIcons({ nodes: [btn] });
  }
}

async function confirmPatientOrder() {
  const pharmacySelect = document.getElementById('order-pharmacy');
  const pharmacyId     = pharmacySelect.value;
  const pharmacyName   = pharmacySelect.selectedOptions[0]?.dataset?.name || '';
  const address        = document.getElementById('order-address')?.value?.trim();
  const method         = document.querySelector('input[name="payment"]:checked')?.value || 'orange_money';
  const btn            = document.getElementById('btn-confirm-order');

  if (!pharmacyId) { toast('Sélectionnez une pharmacie.', 'error'); return; }
  if (!address)    { toast('Entrez votre adresse de livraison.', 'error'); return; }

  btn.disabled = true;
  btn.innerHTML = '<span class="spin" style="display:inline-block;width:14px;height:14px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;animation:rotating .6s linear infinite;"></span> Commande...';

  try {
    const order = await Orders.create({
      prescriptionId: _currentPrescId,
      pharmacyId,
      pharmacyName,
      deliveryAddress: address,
      paymentMethod: method,
      items: [],
      notes: ''
    });
    toast('Commande passée avec succès ! #' + order.id.slice(0,8), 'success');
    hideModal('modal-order');
    _currentPrescId = null;
    await renderPatientPrescriptions(window._currentProfile, document.getElementById('patient-content'));
  } catch(e) {
    toast('Erreur commande: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="check-circle"></i> Confirmer la commande';
    lucide.createIcons({ nodes: [btn] });
  }
}

// ---- ORDERS ----
async function renderPatientOrders(user, el) {
  let orders = [];
  try { orders = await Orders.getAll(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header"><h1>Mes Commandes</h1></div>
    ${orders.length === 0 ? `
      <div class="empty-state">
        <div class="empty-icon"><i data-lucide="package"></i></div>
        <h3>Aucune commande</h3>
        <p>Vous n'avez pas encore passé de commande.</p>
      </div>` : `
      <div class="orders-list">
        ${orders.map(o => `
          <div class="order-card" onclick="patientViewOrder('${o.id}')">
            <div class="order-card-header">
              <div>
                <div class="order-card-title">${esc(o.pharmacyName)}</div>
                <div class="order-card-date">${fmtDateTime(o.createdAt)}</div>
              </div>
              <span class="badge ${orderStatusClass(o.status)}">${orderStatusLabel(o.status)}</span>
            </div>
            <div class="order-card-body">
              <div class="order-detail"><i data-lucide="map-pin"></i> ${esc(o.patientAddress||'—')}</div>
              <div class="order-detail"><i data-lucide="credit-card"></i> ${paymentMethodLabel(o.paymentMethod)}</div>
              ${o.deliveryPersonName ? `<div class="order-detail"><i data-lucide="truck"></i> ${esc(o.deliveryPersonName)}</div>` : ''}
            </div>
            <div class="order-card-footer">
              <span class="order-total">${fmtMoney(o.totalAmount)}</span>
              <span class="badge ${o.paymentStatus === 'paid' ? 'badge-success' : 'badge-warning'}">${o.paymentStatus === 'paid' ? 'Payé' : 'En attente'}</span>
            </div>
          </div>`).join('')}
      </div>`}`;
}

async function patientViewOrder(orderId) {
  try {
    const order = await Orders.getById(orderId);
    const html = `
      <div class="modal-overlay" id="modal-order-detail" style="display:flex;" onclick="closeModalOverlay(event,'modal-order-detail')">
        <div class="modal-box modal-large">
          <div class="modal-header">
            <h3>Commande #${order.id.slice(0,8)}</h3>
            <button class="modal-close" onclick="hideModal('modal-order-detail')"><i data-lucide="x"></i></button>
          </div>
          <div class="modal-body">
            <div class="detail-row"><span>Pharmacie</span><strong>${esc(order.pharmacyName)}</strong></div>
            <div class="detail-row"><span>Statut</span><span class="badge ${orderStatusClass(order.status)}">${orderStatusLabel(order.status)}</span></div>
            <div class="detail-row"><span>Paiement</span><span class="badge ${order.paymentStatus==='paid'?'badge-success':'badge-warning'}">${order.paymentStatus==='paid'?'Payé':'En attente'}</span></div>
            <div class="detail-row"><span>Mode</span><strong>${paymentMethodLabel(order.paymentMethod)}</strong></div>
            <div class="detail-row"><span>Adresse</span><strong>${esc(order.patientAddress||'—')}</strong></div>
            ${order.deliveryPersonName ? `<div class="detail-row"><span>Livreur</span><strong>${esc(order.deliveryPersonName)}</strong></div>` : ''}
            <hr style="margin:1rem 0;border-color:var(--slate-200);"/>
            ${order.items?.length ? `
              <h4 style="margin-bottom:.5rem;">Médicaments</h4>
              ${order.items.map(it => `
                <div class="detail-row">
                  <span>${esc(it.name)} ×${it.quantity}</span>
                  <strong>${fmtMoney(it.total||0)}</strong>
                </div>`).join('')}
              <hr style="margin:1rem 0;border-color:var(--slate-200);"/>` : ''}
            <div class="detail-row"><span>Sous-total</span><strong>${fmtMoney(order.subtotal||0)}</strong></div>
            <div class="detail-row"><span>Livraison</span><strong>${fmtMoney(order.deliveryFee||0)}</strong></div>
            <div class="detail-row total-row"><span>Total</span><strong class="text-primary">${fmtMoney(order.totalAmount||0)}</strong></div>
            <div class="modal-footer">
              <button class="btn-outline" onclick="hideModal('modal-order-detail')">Fermer</button>
            </div>
          </div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
    lucide.createIcons();
  } catch(e) {
    toast('Erreur chargement commande: ' + e.message, 'error');
  }
}

async function patientViewPrescription(prescId) {
  try {
    const p = await Prescriptions.getById(prescId);
    const html = `
      <div class="modal-overlay" id="modal-presc-detail" style="display:flex;" onclick="closeModalOverlay(event,'modal-presc-detail')">
        <div class="modal-box modal-large">
          <div class="modal-header">
            <h3>Ordonnance</h3>
            <button class="modal-close" onclick="hideModal('modal-presc-detail')"><i data-lucide="x"></i></button>
          </div>
          <div class="modal-body">
            <div class="detail-row"><span>Statut</span><span class="badge ${prescStatusClass(p.status)}">${prescStatusLabel(p.status)}</span></div>
            <div class="detail-row"><span>Type</span><strong>${p.requestType === 'full' ? 'Complète' : 'Partielle'}</strong></div>
            <div class="detail-row"><span>Date</span><strong>${fmtDate(p.createdAt)}</strong></div>
            ${p.imageUrl ? `<img src="${p.imageUrl}" alt="Ordonnance" style="width:100%;border-radius:.75rem;margin:1rem 0;"/>` : ''}
            ${p.extractedData?.medications?.length ? `
              <h4>Médicaments prescrits</h4>
              ${p.extractedData.medications.map(m => `
                <div class="detail-row">
                  <span>${esc(m.name)}</span>
                  <strong>${esc(m.dosage||'')} ${m.duration?'– '+esc(m.duration):''}</strong>
                </div>`).join('')}` : ''}
            ${p.notes ? `<div class="detail-row"><span>Notes</span><strong>${esc(p.notes)}</strong></div>` : ''}
            <div class="modal-footer">
              <button class="btn-outline" onclick="hideModal('modal-presc-detail')">Fermer</button>
              ${p.status === 'pending' ? `<button class="btn-primary" onclick="hideModal('modal-presc-detail'); showOrderFromPrescription('${p.id}')"><i data-lucide='shopping-cart'></i> Commander</button>` : ''}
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

// ---- PHARMACIES ----
async function renderPatientPharmacies(user, el) {
  let pharmacies = [];
  try { pharmacies = await Pharmacies.getActive(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header"><h1>Pharmacies Disponibles</h1></div>
    <div class="search-bar">
      <div class="input-icon-wrap">
        <i data-lucide="search"></i>
        <input class="form-control" id="pharma-search" type="text" placeholder="Rechercher une pharmacie..." oninput="filterPharmacies(this.value)"/>
      </div>
    </div>
    <div id="pharma-list" class="pharmacy-grid">
      ${pharmacies.map(p => `
        <div class="pharmacy-card" data-name="${esc(p.name)}" data-loc="${esc(p.locality||'')}">
          <div class="pharma-header">
            <div class="pharma-icon"><i data-lucide="cross"></i></div>
            <div>
              <div class="pharma-name">${esc(p.name)}</div>
              <div class="pharma-loc"><i data-lucide="map-pin"></i> ${esc(p.locality||p.address)}</div>
            </div>
            <span class="badge ${p.isOnDuty ? 'badge-success' : 'badge-default'}">${p.isOnDuty ? 'De garde' : 'Fermée'}</span>
          </div>
          <div class="pharma-body">
            <div class="pharma-info"><i data-lucide="phone"></i> ${esc(p.phone)}</div>
            <div class="pharma-info"><i data-lucide="map-pin"></i> ${esc(p.address)}</div>
            ${p.rating ? `<div class="pharma-info"><i data-lucide="star"></i> ${p.rating}/5</div>` : ''}
          </div>
          <button class="btn-primary w-full mt-2" onclick="patientSelectPharmacy('${p.id}','${esc(p.name)}')">
            <i data-lucide="shopping-cart"></i> Commander ici
          </button>
        </div>`).join('')}
    </div>`;
  lucide.createIcons();
}

function filterPharmacies(q) {
  const cards = document.querySelectorAll('#pharma-list .pharmacy-card');
  const lower = q.toLowerCase();
  cards.forEach(c => {
    const name = c.dataset.name?.toLowerCase() || '';
    const loc  = c.dataset.loc?.toLowerCase() || '';
    c.style.display = (!q || name.includes(lower) || loc.includes(lower)) ? 'block' : 'none';
  });
}

function patientSelectPharmacy(pharmacyId, pharmacyName) {
  _currentPrescId = null;
  document.getElementById('order-pharmacy') && (document.getElementById('order-pharmacy').value = pharmacyId);
  patientTab('prescriptions', document.querySelectorAll('#patient-sidebar .nav-item')[1]);
  setTimeout(() => { showModal('modal-order'); lucide.createIcons(); }, 300);
}

// ---- WALLET ----
async function renderPatientWallet(user, el) {
  let walletData = { balance: user.walletBalance || 0, transactions: [] };
  try { walletData = await Wallet.get(); } catch(e) {}
  el.innerHTML = `
    <div class="dash-header"><h1>Mon Portefeuille</h1></div>
    <div class="wallet-card">
      <div class="wallet-balance-label">Solde disponible</div>
      <div class="wallet-balance">${fmtMoney(walletData.balance)}</div>
      <div class="wallet-actions">
        <button class="btn-primary" onclick="showTopupModal()"><i data-lucide="plus-circle"></i> Recharger</button>
        <button class="btn-outline" onclick="showWithdrawModal()"><i data-lucide="arrow-down-circle"></i> Retirer</button>
      </div>
    </div>
    <div class="section-card">
      <h2 class="section-title">Historique des transactions</h2>
      ${walletData.transactions.length === 0 ? '<div class="empty-mini">Aucune transaction</div>' :
        walletData.transactions.slice(0,20).map(t => `
          <div class="tx-row">
            <div class="tx-icon ${t.type==='credit'?'tx-credit':'tx-debit'}">
              <i data-lucide="${t.type==='credit'?'arrow-down-circle':'arrow-up-circle'}"></i>
            </div>
            <div class="tx-info">
              <div class="tx-desc">${esc(t.description||'Transaction')}</div>
              <div class="tx-date">${fmtDateTime(t.createdAt)}</div>
            </div>
            <div class="tx-amount ${t.type==='credit'?'tx-amt-green':'tx-amt-red'}">
              ${t.type==='credit'?'+':'-'}${fmtMoney(t.amount)}
            </div>
          </div>`).join('')}
    </div>

    <!-- Topup Modal -->
    <div id="modal-topup" class="modal-overlay" style="display:none;" onclick="closeModalOverlay(event,'modal-topup')">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Recharger mon portefeuille</h3>
          <button class="modal-close" onclick="hideModal('modal-topup')"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Montant (FCFA)</label>
            <input class="form-control" id="topup-amount" type="number" min="500" step="500" placeholder="5000"/>
          </div>
          <div class="form-group">
            <label class="form-label">Moyen de paiement</label>
            <select class="form-control" id="topup-method">
              <option value="orange_money">Orange Money</option>
              <option value="moov_money">Moov Money</option>
              <option value="telecel_cash">Telecel Cash</option>
            </select>
          </div>
          <div class="modal-footer">
            <button class="btn-outline" onclick="hideModal('modal-topup')">Annuler</button>
            <button class="btn-primary" onclick="doTopup()"><i data-lucide="plus-circle"></i> Recharger</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Withdraw Modal -->
    <div id="modal-withdraw" class="modal-overlay" style="display:none;" onclick="closeModalOverlay(event,'modal-withdraw')">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Retirer des fonds</h3>
          <button class="modal-close" onclick="hideModal('modal-withdraw')"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Montant (FCFA) – Solde: ${fmtMoney(walletData.balance)}</label>
            <input class="form-control" id="withdraw-amount" type="number" min="500" max="${walletData.balance}" placeholder="5000"/>
          </div>
          <div class="form-group">
            <label class="form-label">Moyen</label>
            <select class="form-control" id="withdraw-method">
              <option value="orange_money">Orange Money</option>
              <option value="moov_money">Moov Money</option>
              <option value="telecel_cash">Telecel Cash</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Numéro de compte</label>
            <input class="form-control" id="withdraw-account" type="tel" placeholder="+226 70 00 00 00"/>
          </div>
          <div class="modal-footer">
            <button class="btn-outline" onclick="hideModal('modal-withdraw')">Annuler</button>
            <button class="btn-primary" onclick="doWithdraw()"><i data-lucide="arrow-down-circle"></i> Retirer</button>
          </div>
        </div>
      </div>
    </div>`;
  lucide.createIcons();
}

function showTopupModal()    { showModal('modal-topup');    lucide.createIcons(); }
function showWithdrawModal() { showModal('modal-withdraw'); lucide.createIcons(); }

function getActiveContent() {
  // Return the active dashboard content container
  const role = window._currentProfile?.role;
  const map = {
    patient:     'patient-content',
    pharmacist:  'pharmacist-content',
    delivery:    'delivery-content',
    admin:       'admin-content',
    'super-admin':'admin-content'
  };
  return document.getElementById(map[role] || 'patient-content');
}

async function doTopup() {
  const amount = Number(document.getElementById('topup-amount')?.value);
  const method = document.getElementById('topup-method')?.value;
  if (!amount || amount < 500) { toast('Montant minimum : 500 FCFA', 'error'); return; }
  try {
    const res = await Wallet.topup(amount, method);
    toast(`Rechargement de ${fmtMoney(amount)} effectué !`, 'success');
    hideModal('modal-topup');
    window._currentProfile.walletBalance = res.balance;
    await renderPatientWallet(window._currentProfile, getActiveContent());
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function doWithdraw() {
  const amount  = Number(document.getElementById('withdraw-amount')?.value);
  const method  = document.getElementById('withdraw-method')?.value;
  const account = document.getElementById('withdraw-account')?.value?.trim();
  if (!amount || amount < 500) { toast('Montant minimum : 500 FCFA', 'error'); return; }
  if (!account) { toast('Entrez votre numéro de compte.', 'error'); return; }
  try {
    const res = await Wallet.withdraw(amount, method, account);
    toast(`Demande de retrait de ${fmtMoney(amount)} envoyée !`, 'success');
    hideModal('modal-withdraw');
    window._currentProfile.walletBalance = res.balance;
    await renderPatientWallet(window._currentProfile, getActiveContent());
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

// ---- PROFILE ----
async function renderPatientProfile(user, el) {
  el.innerHTML = `
    <div class="dash-header"><h1>Mon Profil</h1></div>
    <div class="profile-card">
      <div class="profile-avatar">
        ${user.photoUrl ? `<img src="${esc(user.photoUrl)}" alt="Avatar"/>` : `<div class="avatar-placeholder">${(user.name||'?')[0].toUpperCase()}</div>`}
      </div>
      <div class="profile-info">
        <h2>${esc(user.name)}</h2>
        <p class="badge badge-info">${roleLabel(user.role)}</p>
        <p>${esc(user.email)}</p>
      </div>
    </div>
    <div class="section-card">
      <h2 class="section-title">Modifier mes informations</h2>
      <form onsubmit="event.preventDefault(); savePatientProfile();" novalidate>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Nom complet</label>
            <div class="input-icon-wrap"><i data-lucide="user"></i>
              <input class="form-control" id="profile-name" type="text" value="${esc(user.name)}" required/>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Téléphone</label>
            <div class="input-icon-wrap"><i data-lucide="phone"></i>
              <input class="form-control" id="profile-phone" type="tel" value="${esc(user.phone||'')}"/>
            </div>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Adresse de livraison par défaut</label>
          <div class="input-icon-wrap"><i data-lucide="map-pin"></i>
            <input class="form-control" id="profile-address" type="text" value="${esc(user.address||'')}" placeholder="Votre adresse complète"/>
          </div>
        </div>
        <button type="submit" class="btn-primary">
          <i data-lucide="save"></i> Enregistrer
        </button>
      </form>
    </div>
    <div class="section-card">
      <h2 class="section-title">Changer le mot de passe</h2>
      <form onsubmit="event.preventDefault(); changePatientPassword();" novalidate>
        <div class="form-group">
          <label class="form-label">Mot de passe actuel</label>
          <div class="input-icon-wrap"><i data-lucide="lock"></i>
            <input class="form-control" id="old-pwd" type="password" placeholder="••••••••"/>
            <button type="button" class="toggle-pass" onclick="togglePass('old-pwd',this)"><i data-lucide="eye"></i></button>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Nouveau mot de passe</label>
          <div class="input-icon-wrap"><i data-lucide="lock"></i>
            <input class="form-control" id="new-pwd" type="password" placeholder="••••••••"/>
            <button type="button" class="toggle-pass" onclick="togglePass('new-pwd',this)"><i data-lucide="eye"></i></button>
          </div>
        </div>
        <button type="submit" class="btn-primary">
          <i data-lucide="key"></i> Changer le mot de passe
        </button>
      </form>
    </div>`;
  lucide.createIcons();
}

async function savePatientProfile() {
  const name    = document.getElementById('profile-name')?.value?.trim();
  const phone   = document.getElementById('profile-phone')?.value?.trim();
  const address = document.getElementById('profile-address')?.value?.trim();
  if (!name) { toast('Le nom est requis.', 'error'); return; }
  try {
    const updated = await Users.update({ name, phone, address });
    window._currentProfile = updated;
    window._currentUser    = updated;
    setCachedUser(updated);
    updateHeaderUser(updated);
    toast('Profil mis à jour !', 'success');
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}

async function changePatientPassword() {
  const oldPwd = document.getElementById('old-pwd')?.value;
  const newPwd = document.getElementById('new-pwd')?.value;
  if (!oldPwd || !newPwd) { toast('Remplissez les deux champs.', 'error'); return; }
  if (newPwd.length < 6) { toast('Nouveau mot de passe trop court.', 'error'); return; }
  try {
    await Auth.changePassword(oldPwd, newPwd);
    toast('Mot de passe changé avec succès !', 'success');
    document.getElementById('old-pwd').value = '';
    document.getElementById('new-pwd').value = '';
  } catch(e) {
    toast('Erreur: ' + e.message, 'error');
  }
}
