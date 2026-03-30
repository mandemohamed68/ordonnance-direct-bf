// ============================================
// server/index.js – Serveur Express complet
// Ordonnance Direct – Sans Firebase
// ============================================

const express    = require('express');
const bcrypt     = require('bcryptjs');
const jwt        = require('jsonwebtoken');
const cors       = require('cors');
const path       = require('path');
const fs         = require('fs');
const multer     = require('multer');
const { v4: uuidv4 } = require('uuid');

const app  = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'ordodirect_secret_2024_bf_secure';

// ---- DB path ----
const DB_PATH = path.join(__dirname, '../data/db.json');
const UPLOADS_DIR = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// ---- Read/Write DB ----
function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch(e) {
    console.error('DB read error:', e.message);
    return { users:[], pharmacies:[], prescriptions:[], orders:[], transactions:[], notifications:[], support_messages:[], withdrawal_requests:[], settings:{} };
  }
}
function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// ---- Multer for file uploads ----
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ---- Middleware ----
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, '../public')));

// ---- Auth Middleware ----
function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Non authentifié' });
  try {
    const decoded = jwt.verify(auth.split(' ')[1], JWT_SECRET);
    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  } catch(e) {
    return res.status(401).json({ error: 'Token invalide' });
  }
}

function adminOnly(req, res, next) {
  if (req.userRole !== 'admin' && req.userRole !== 'super-admin') return res.status(403).json({ error: 'Accès refusé' });
  next();
}

// ============================================
// AUTH ROUTES
// ============================================

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis' });
  const db = readDB();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
  if (user.status === 'suspended') return res.status(403).json({ error: 'Compte suspendu. Contactez le support.' });
  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  const { password: _, ...userSafe } = user;
  res.json({ token, user: userSafe });
});

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, phone, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Nom, email et mot de passe requis' });
  if (password.length < 6) return res.status(400).json({ error: 'Mot de passe trop court (min. 6 caractères)' });
  const db = readDB();
  if (db.users.find(u => u.email.toLowerCase() === email.toLowerCase()))
    return res.status(409).json({ error: 'Cet email est déjà utilisé' });
  const hash = await bcrypt.hash(password, 10);
  const isAdmin = email.toLowerCase() === 'mandemohamed68@gmail.com';
  const newUser = {
    id: uuidv4(),
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password: hash,
    role: isAdmin ? 'admin' : (role || 'patient'),
    phone: phone || '',
    address: '',
    walletBalance: 0,
    status: 'active',
    photoUrl: '',
    createdAt: new Date().toISOString()
  };
  db.users.push(newUser);
  writeDB(db);
  const token = jwt.sign({ id: newUser.id, role: newUser.role, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
  const { password: _, ...userSafe } = newUser;
  res.status(201).json({ token, user: userSafe });
});

// POST /api/auth/reset-password (simulé – envoie juste un message)
app.post('/api/auth/reset-password', (req, res) => {
  const { email } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return res.status(404).json({ error: 'Aucun compte avec cet email' });
  // En production, envoyer un email. Ici on retourne le token de reset
  const resetToken = jwt.sign({ id: user.id, type: 'reset' }, JWT_SECRET, { expiresIn: '1h' });
  res.json({ message: 'Email de réinitialisation envoyé (simulation)', resetToken });
});

// POST /api/auth/change-password
app.post('/api/auth/change-password', authMiddleware, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Nouveau mot de passe trop court' });
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.userId);
  if (idx === -1) return res.status(404).json({ error: 'Utilisateur introuvable' });
  const match = await bcrypt.compare(currentPassword, db.users[idx].password);
  if (!match) return res.status(400).json({ error: 'Mot de passe actuel incorrect' });
  db.users[idx].password = await bcrypt.hash(newPassword, 10);
  writeDB(db);
  res.json({ message: 'Mot de passe modifié avec succès' });
});

// ============================================
// USER ROUTES
// ============================================

// GET /api/users/me
app.get('/api/users/me', authMiddleware, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
  const { password: _, ...safe } = user;
  res.json(safe);
});

// PUT /api/users/me
app.put('/api/users/me', authMiddleware, (req, res) => {
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.userId);
  if (idx === -1) return res.status(404).json({ error: 'Utilisateur introuvable' });
  const allowed = ['name','phone','address','photoUrl','isAvailable'];
  allowed.forEach(k => { if (req.body[k] !== undefined) db.users[idx][k] = req.body[k]; });
  // Allow role update only if not admin (user can't self-promote to admin)
  if (req.body.role && !['admin','super-admin'].includes(req.body.role)) {
    db.users[idx].role = req.body.role;
  }
  db.users[idx].updatedAt = new Date().toISOString();
  writeDB(db);
  const { password: _, ...safe } = db.users[idx];
  res.json(safe);
});

// GET /api/users (admin)
app.get('/api/users', authMiddleware, adminOnly, (req, res) => {
  const db = readDB();
  const users = db.users.map(({ password: _, ...u }) => u);
  res.json(users);
});

// PUT /api/users/:id (admin)
app.put('/api/users/:id', authMiddleware, adminOnly, async (req, res) => {
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Utilisateur introuvable' });
  const allowed = ['name','phone','address','role','status','walletBalance','pharmacyId'];
  allowed.forEach(k => { if (req.body[k] !== undefined) db.users[idx][k] = req.body[k]; });
  if (req.body.password) db.users[idx].password = await bcrypt.hash(req.body.password, 10);
  db.users[idx].updatedAt = new Date().toISOString();
  writeDB(db);
  const { password: _, ...safe } = db.users[idx];
  res.json(safe);
});

// DELETE /api/users/:id (admin)
app.delete('/api/users/:id', authMiddleware, adminOnly, (req, res) => {
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Utilisateur introuvable' });
  db.users.splice(idx, 1);
  writeDB(db);
  res.json({ message: 'Utilisateur supprimé' });
});

// POST /api/users (admin – créer user)
app.post('/api/users', authMiddleware, adminOnly, async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Champs requis manquants' });
  const db = readDB();
  if (db.users.find(u => u.email.toLowerCase() === email.toLowerCase()))
    return res.status(409).json({ error: 'Email déjà utilisé' });
  const newUser = {
    id: uuidv4(), name, email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10),
    role: role || 'patient', phone: phone || '',
    address: '', walletBalance: 0, status: 'active', photoUrl: '',
    createdAt: new Date().toISOString()
  };
  db.users.push(newUser);
  writeDB(db);
  const { password: _, ...safe } = newUser;
  res.status(201).json(safe);
});

// ============================================
// PHARMACY ROUTES
// ============================================

app.get('/api/pharmacies', (req, res) => {
  const db = readDB();
  res.json(db.pharmacies || []);
});

app.get('/api/pharmacies/active', (req, res) => {
  const db = readDB();
  res.json((db.pharmacies || []).filter(p => p.status === 'active'));
});

app.get('/api/pharmacies/:id', (req, res) => {
  const db = readDB();
  const p = db.pharmacies.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Pharmacie introuvable' });
  res.json(p);
});

app.post('/api/pharmacies', authMiddleware, adminOnly, (req, res) => {
  const db = readDB();
  const p = { id: uuidv4(), ...req.body, createdAt: new Date().toISOString() };
  db.pharmacies.push(p);
  writeDB(db);
  res.status(201).json(p);
});

app.put('/api/pharmacies/:id', authMiddleware, (req, res) => {
  const db = readDB();
  const idx = db.pharmacies.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Pharmacie introuvable' });
  db.pharmacies[idx] = { ...db.pharmacies[idx], ...req.body, id: req.params.id, updatedAt: new Date().toISOString() };
  writeDB(db);
  res.json(db.pharmacies[idx]);
});

app.delete('/api/pharmacies/:id', authMiddleware, adminOnly, (req, res) => {
  const db = readDB();
  const idx = db.pharmacies.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Pharmacie introuvable' });
  db.pharmacies.splice(idx, 1);
  writeDB(db);
  res.json({ message: 'Pharmacie supprimée' });
});

// ============================================
// PRESCRIPTION ROUTES
// ============================================

app.get('/api/prescriptions', authMiddleware, (req, res) => {
  const db = readDB();
  let list = db.prescriptions || [];
  if (req.userRole === 'patient') list = list.filter(p => p.patientId === req.userId);
  else if (req.userRole === 'pharmacist') {
    const user = db.users.find(u => u.id === req.userId);
    list = list.filter(p => p.pharmacyId === user?.pharmacyId || p.status === 'pending');
  }
  res.json(list.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.get('/api/prescriptions/:id', authMiddleware, (req, res) => {
  const db = readDB();
  const p = db.prescriptions.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Ordonnance introuvable' });
  res.json(p);
});

app.post('/api/prescriptions', authMiddleware, upload.single('image'), (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  let extractedData = {};
  try { extractedData = JSON.parse(req.body.extractedData || '{}'); } catch(e) {}
  const presc = {
    id: uuidv4(),
    patientId: req.userId,
    patientName: user?.name || '',
    imageUrl: req.file ? `/uploads/${req.file.filename}` : (req.body.imageUrl || ''),
    extractedData,
    requestType: req.body.requestType || 'full',
    status: 'pending',
    pharmacyId: null,
    notes: req.body.notes || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  db.prescriptions.push(presc);
  writeDB(db);
  res.status(201).json(presc);
});

app.put('/api/prescriptions/:id', authMiddleware, (req, res) => {
  const db = readDB();
  const idx = db.prescriptions.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Ordonnance introuvable' });
  db.prescriptions[idx] = { ...db.prescriptions[idx], ...req.body, id: req.params.id, updatedAt: new Date().toISOString() };
  writeDB(db);
  res.json(db.prescriptions[idx]);
});

// ============================================
// ORDER ROUTES
// ============================================

app.get('/api/orders', authMiddleware, (req, res) => {
  const db = readDB();
  let list = db.orders || [];
  if (req.userRole === 'patient')    list = list.filter(o => o.patientId === req.userId);
  else if (req.userRole === 'pharmacist') {
    const user = db.users.find(u => u.id === req.userId);
    list = list.filter(o => o.pharmacyId === user?.pharmacyId);
  }
  else if (req.userRole === 'delivery') list = list.filter(o => o.deliveryPersonId === req.userId || o.status === 'ready_for_delivery');
  res.json(list.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.get('/api/orders/:id', authMiddleware, (req, res) => {
  const db = readDB();
  const o = db.orders.find(o => o.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'Commande introuvable' });
  res.json(o);
});

app.post('/api/orders', authMiddleware, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  const settings = db.settings || {};
  const now = new Date();
  const hour = now.getHours();
  const isNight = hour >= (settings.nightStartHour || 20) || hour < (settings.nightEndHour || 6);
  const deliveryFee = isNight ? (settings.nightDeliveryFee || 1500) : (settings.dayDeliveryFee || 1000);
  const items = req.body.items || [];
  const subtotal = items.reduce((s, i) => s + (i.total || 0), 0);
  const commission = Math.round(subtotal * (settings.commissionPercentage || 10) / 100);
  const order = {
    id: uuidv4(),
    prescriptionId: req.body.prescriptionId || null,
    patientId: req.userId,
    patientName: user?.name || '',
    patientPhone: user?.phone || '',
    patientAddress: req.body.deliveryAddress || user?.address || '',
    pharmacyId: req.body.pharmacyId,
    pharmacyName: req.body.pharmacyName || '',
    deliveryPersonId: null,
    deliveryPersonName: null,
    items,
    subtotal,
    deliveryFee,
    commissionAmount: commission,
    totalAmount: subtotal + deliveryFee,
    paymentMethod: req.body.paymentMethod || 'cash',
    paymentStatus: 'pending',
    status: 'pending',
    deliveryLocation: req.body.deliveryLocation || null,
    notes: req.body.notes || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  db.orders.push(order);
  // Update prescription status
  if (order.prescriptionId) {
    const pIdx = db.prescriptions.findIndex(p => p.id === order.prescriptionId);
    if (pIdx !== -1) { db.prescriptions[pIdx].status = 'processing'; db.prescriptions[pIdx].pharmacyId = order.pharmacyId; }
  }
  // Notification to pharmacist
  const pharmacy = db.pharmacies.find(p => p.id === req.body.pharmacyId);
  if (pharmacy?.pharmacistId) {
    db.notifications.push({
      id: uuidv4(), userId: pharmacy.pharmacistId,
      title: 'Nouvelle commande', message: `Nouvelle ordonnance de ${user?.name}`,
      type: 'order', referenceId: order.id, read: false, createdAt: new Date().toISOString()
    });
  }
  writeDB(db);
  res.status(201).json(order);
});

app.put('/api/orders/:id', authMiddleware, (req, res) => {
  const db = readDB();
  const idx = db.orders.findIndex(o => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Commande introuvable' });
  const old = db.orders[idx];
  db.orders[idx] = { ...old, ...req.body, id: req.params.id, updatedAt: new Date().toISOString() };
  // Auto payment on delivery
  if (req.body.status === 'delivered' && old.status !== 'delivered') {
    db.orders[idx].paymentStatus = 'paid';
    // Add commission transaction
    db.transactions.push({
      id: uuidv4(), type: 'commission', amount: old.commissionAmount,
      description: `Commission commande #${req.params.id.slice(0,8)}`,
      orderId: req.params.id, createdAt: new Date().toISOString()
    });
  }
  writeDB(db);
  res.json(db.orders[idx]);
});

// ============================================
// WALLET ROUTES
// ============================================

// GET /api/wallet
app.get('/api/wallet', authMiddleware, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
  const txs = db.transactions.filter(t => t.userId === req.userId).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ balance: user.walletBalance || 0, transactions: txs });
});

// POST /api/wallet/topup (simulé)
app.post('/api/wallet/topup', authMiddleware, (req, res) => {
  const { amount, method } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Montant invalide' });
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.userId);
  if (idx === -1) return res.status(404).json({ error: 'Utilisateur introuvable' });
  db.users[idx].walletBalance = (db.users[idx].walletBalance || 0) + Number(amount);
  const tx = {
    id: uuidv4(), userId: req.userId, type: 'credit', amount: Number(amount),
    description: `Recharge via ${method || 'Mobile Money'}`,
    createdAt: new Date().toISOString()
  };
  db.transactions.push(tx);
  writeDB(db);
  res.json({ balance: db.users[idx].walletBalance, transaction: tx });
});

// POST /api/wallet/withdraw
app.post('/api/wallet/withdraw', authMiddleware, (req, res) => {
  const { amount, method, accountNumber } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Montant invalide' });
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.userId);
  if (idx === -1) return res.status(404).json({ error: 'Utilisateur introuvable' });
  if ((db.users[idx].walletBalance || 0) < amount) return res.status(400).json({ error: 'Solde insuffisant' });
  db.users[idx].walletBalance -= Number(amount);
  const req_w = {
    id: uuidv4(), userId: req.userId, userName: db.users[idx].name,
    amount: Number(amount), method: method || 'orange_money',
    accountNumber: accountNumber || '', status: 'pending',
    createdAt: new Date().toISOString()
  };
  db.withdrawal_requests.push(req_w);
  db.transactions.push({
    id: uuidv4(), userId: req.userId, type: 'debit', amount: Number(amount),
    description: `Retrait ${method || 'Mobile Money'}`, createdAt: new Date().toISOString()
  });
  writeDB(db);
  res.json({ message: 'Demande de retrait envoyée', balance: db.users[idx].walletBalance });
});

// ============================================
// NOTIFICATION ROUTES
// ============================================

app.get('/api/notifications', authMiddleware, (req, res) => {
  const db = readDB();
  const list = (db.notifications || []).filter(n => n.userId === req.userId)
    .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(list);
});

app.put('/api/notifications/:id/read', authMiddleware, (req, res) => {
  const db = readDB();
  const idx = db.notifications.findIndex(n => n.id === req.params.id && n.userId === req.userId);
  if (idx === -1) return res.status(404).json({ error: 'Notification introuvable' });
  db.notifications[idx].read = true;
  writeDB(db);
  res.json(db.notifications[idx]);
});

app.put('/api/notifications/read-all', authMiddleware, (req, res) => {
  const db = readDB();
  db.notifications.forEach(n => { if (n.userId === req.userId) n.read = true; });
  writeDB(db);
  res.json({ message: 'Toutes les notifications lues' });
});

// ============================================
// SUPPORT ROUTES
// ============================================

app.get('/api/support', authMiddleware, (req, res) => {
  const db = readDB();
  let msgs = db.support_messages || [];
  if (req.userRole !== 'admin' && req.userRole !== 'super-admin') {
    msgs = msgs.filter(m => m.chatId === req.userId);
  }
  res.json(msgs.sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt)));
});

app.post('/api/support', authMiddleware, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  const msg = {
    id: uuidv4(),
    chatId: req.body.chatId || req.userId,
    senderId: req.userId,
    senderName: user?.name || '',
    text: req.body.text,
    isAdmin: req.userRole === 'admin' || req.userRole === 'super-admin',
    read: false,
    createdAt: new Date().toISOString()
  };
  db.support_messages.push(msg);
  writeDB(db);
  res.status(201).json(msg);
});

// ============================================
// SETTINGS ROUTES
// ============================================

app.get('/api/settings', (req, res) => {
  const db = readDB();
  res.json(db.settings || {});
});

app.put('/api/settings', authMiddleware, adminOnly, (req, res) => {
  const db = readDB();
  db.settings = { ...db.settings, ...req.body };
  writeDB(db);
  res.json(db.settings);
});

// ============================================
// STATS ROUTES (admin)
// ============================================

app.get('/api/stats', authMiddleware, adminOnly, (req, res) => {
  const db = readDB();
  const orders = db.orders || [];
  const users  = db.users  || [];
  const today  = new Date().toDateString();
  res.json({
    totalUsers:         users.length,
    totalPatients:      users.filter(u => u.role === 'patient').length,
    totalPharmacists:   users.filter(u => u.role === 'pharmacist').length,
    totalDelivery:      users.filter(u => u.role === 'delivery').length,
    totalOrders:        orders.length,
    ordersToday:        orders.filter(o => new Date(o.createdAt).toDateString() === today).length,
    totalRevenue:       orders.filter(o => o.paymentStatus === 'paid').reduce((s,o) => s + (o.totalAmount||0), 0),
    revenueToday:       orders.filter(o => o.paymentStatus === 'paid' && new Date(o.createdAt).toDateString() === today).reduce((s,o) => s + (o.totalAmount||0), 0),
    totalCommission:    orders.filter(o => o.paymentStatus === 'paid').reduce((s,o) => s + (o.commissionAmount||0), 0),
    pendingOrders:      orders.filter(o => o.status === 'pending').length,
    processingOrders:   orders.filter(o => o.status === 'processing').length,
    deliveredOrders:    orders.filter(o => o.status === 'delivered').length,
    totalPharmacies:    (db.pharmacies||[]).length,
    activePharmacies:   (db.pharmacies||[]).filter(p => p.status === 'active').length,
    pendingPrescriptions: (db.prescriptions||[]).filter(p => p.status === 'pending').length,
    pendingWithdrawals: (db.withdrawal_requests||[]).filter(w => w.status === 'pending').length,
  });
});

// Withdrawal requests (admin)
app.get('/api/withdrawals', authMiddleware, adminOnly, (req, res) => {
  const db = readDB();
  res.json((db.withdrawal_requests || []).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.put('/api/withdrawals/:id', authMiddleware, adminOnly, (req, res) => {
  const db = readDB();
  const idx = db.withdrawal_requests.findIndex(w => w.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Demande introuvable' });
  db.withdrawal_requests[idx] = { ...db.withdrawal_requests[idx], ...req.body, id: req.params.id };
  writeDB(db);
  res.json(db.withdrawal_requests[idx]);
});

// ============================================
// UPLOAD ROUTE
// ============================================

app.post('/api/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier' });
  res.json({ url: `/uploads/${req.file.filename}`, filename: req.file.filename });
});

// ============================================
// CATCH-ALL – Serve SPA
// ============================================

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ============================================
// START
// ============================================
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Ordonnance Direct démarré sur http://localhost:${PORT}`);
  console.log(`📂 Base de données: ${DB_PATH}`);
});
