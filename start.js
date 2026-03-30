#!/usr/bin/env node
/**
 * Ordonnance Direct – Script de démarrage
 * Lance automatiquement le serveur avec vérification de l'environnement
 */

const { execSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, 'data', 'db.json');

console.log('\n' + '='.repeat(60));
console.log('   🏥 ORDONNANCE DIRECT – Démarrage du serveur');
console.log('='.repeat(60));

// Check if node_modules exists
if (!fs.existsSync(path.join(__dirname, 'node_modules'))) {
  console.log('\n⚙️  Installation des dépendances...');
  execSync('npm install', { cwd: __dirname, stdio: 'inherit' });
}

// Check if DB exists
if (!fs.existsSync(DB_PATH)) {
  console.log('\n⚠️  Base de données introuvable. Création...');
  const emptyDB = {
    users: [{
      id: 'admin-001',
      name: 'Mohamed Mande',
      email: 'mandemohamed68@gmail.com',
      password: '$2a$10$2P2kYdxfWtogp1wsrVF2wOtsG1da/B1gt6IOEV/PUCwWkKuVu9ItS',
      role: 'admin',
      phone: '+226 70 00 00 01',
      address: 'Ouagadougou',
      walletBalance: 50000,
      status: 'active',
      photoUrl: '',
      createdAt: new Date().toISOString()
    }],
    pharmacies: [],
    prescriptions: [],
    orders: [],
    transactions: [],
    notifications: [],
    support_messages: [],
    withdrawal_requests: [],
    settings: {
      dayDeliveryFee: 1000,
      nightDeliveryFee: 1500,
      nightStartHour: 20,
      nightEndHour: 6,
      commissionPercentage: 10,
      maintenanceMode: false,
      maintenanceMessage: ''
    }
  };
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(emptyDB, null, 2));
}

console.log('\n✅ Environnement vérifié');
console.log(`📂 Base de données: ${DB_PATH}`);
console.log(`🌐 URL: http://localhost:${PORT}`);
console.log('\n📋 Comptes de test (mot de passe: password123):');
console.log('   👑 Admin:     mandemohamed68@gmail.com');
console.log('   👤 Patient:   awa.kone@test.bf');
console.log('   💊 Pharmacien: bsawadogo@pharma.bf');
console.log('   🚚 Livreur:   itraore@livraison.bf');
console.log('\n' + '='.repeat(60) + '\n');

// Start server
const server = spawn('node', [path.join(__dirname, 'server', 'index.js')], {
  cwd: __dirname,
  stdio: 'inherit',
  env: { ...process.env, PORT }
});

server.on('error', (err) => {
  console.error('Erreur démarrage serveur:', err.message);
  process.exit(1);
});

server.on('close', (code) => {
  if (code !== 0) {
    console.error(`Serveur arrêté avec code: ${code}`);
  }
  process.exit(code);
});

// Handle Ctrl+C
process.on('SIGINT', () => {
  console.log('\n\n👋 Arrêt du serveur...');
  server.kill('SIGINT');
});
