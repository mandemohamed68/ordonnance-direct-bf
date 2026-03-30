# 🏥 Ordonnance Direct – Burkina Faso

Plateforme de télé-exécution d'ordonnances médicales pour le Burkina Faso. Permet aux patients d'envoyer leurs ordonnances en ligne, aux pharmaciens de les traiter, et aux livreurs de livrer les médicaments à domicile.

---

## 🚀 Démarrage rapide

### Prérequis
- Node.js 18+ 
- npm 8+

### Installation & Lancement
```bash
# Cloner le dépôt
git clone https://github.com/mandemohamed68/ordonnance-direct-bf.git
cd ordonnance-direct-bf

# Installer les dépendances
npm install

# Lancer le serveur (via script de démarrage intelligent)
node start.js

# Ou directement
npm start
```

L'application sera disponible sur **http://localhost:5000**

---

## 👥 Comptes de démonstration

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| 👑 Admin | mandemohamed68@gmail.com | password123 |
| 👤 Patient | awa.kone@test.bf | password123 |
| 💊 Pharmacien | bsawadogo@pharma.bf | password123 |
| 🚚 Livreur | itraore@livraison.bf | password123 |
| 💊 Pharmacien 2 | aminata.ouedraogo@pharma.bf | password123 |
| 👤 Patient 2 | moussa.ouedraogo@test.bf | password123 |
| 🚚 Livreur 2 | fatima.kabore@livraison.bf | password123 |

---

## 🏗️ Architecture

```
ordodirect/
├── server/
│   └── index.js          # Serveur Express + API REST
├── public/
│   ├── index.html        # SPA principale
│   ├── sw.js             # Service Worker (mode hors-ligne)
│   ├── css/
│   │   └── styles.css    # Styles CSS complets
│   └── js/
│       ├── app.js        # Routage & authentification
│       ├── api.js        # Couche API client
│       ├── admin.js      # Dashboard administrateur
│       ├── patient.js    # Dashboard patient
│       ├── pharmacist.js # Dashboard pharmacien
│       ├── delivery.js   # Dashboard livreur
│       └── utils.js      # Utilitaires partagés
├── data/
│   └── db.json           # Base de données JSON
├── start.js              # Script de démarrage intelligent
└── package.json
```

---

## 🔌 API REST

### Authentification
| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/auth/login` | Connexion |
| POST | `/api/auth/register` | Inscription |
| POST | `/api/auth/reset-password` | Réinitialisation mot de passe |
| POST | `/api/auth/change-password` | Changement mot de passe |

### Utilisateurs
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/users/me` | Profil courant |
| PUT | `/api/users/me` | Mise à jour profil |
| GET | `/api/users` | Liste utilisateurs (admin) |
| POST | `/api/users` | Créer utilisateur (admin) |
| PUT | `/api/users/:id` | Modifier utilisateur (admin) |
| DELETE | `/api/users/:id` | Supprimer utilisateur (admin) |

### Pharmacies
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/pharmacies` | Toutes les pharmacies |
| GET | `/api/pharmacies/active` | Pharmacies actives |
| POST | `/api/pharmacies` | Créer pharmacie (admin) |
| PUT | `/api/pharmacies/:id` | Modifier pharmacie |
| DELETE | `/api/pharmacies/:id` | Supprimer pharmacie (admin) |

### Ordonnances & Commandes
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/prescriptions` | Liste ordonnances |
| POST | `/api/prescriptions` | Soumettre ordonnance (avec image) |
| GET | `/api/orders` | Liste commandes |
| POST | `/api/orders` | Créer commande |
| PUT | `/api/orders/:id` | Mettre à jour commande |

### Portefeuille
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/wallet` | Solde & transactions |
| POST | `/api/wallet/topup` | Recharger (Orange Money, Moov, Telecel) |
| POST | `/api/wallet/withdraw` | Retirer des fonds |

---

## 📱 Fonctionnalités

### Patient
- Soumission d'ordonnances (photo)
- Suivi des commandes en temps réel
- Portefeuille électronique (recharge & retrait)
- Notifications push

### Pharmacien
- Réception et traitement des ordonnances
- Gestion des commandes
- Statut de garde (disponible/indisponible)
- Tableau de bord avec statistiques

### Livreur
- Acceptation de livraisons
- Suivi GPS (Leaflet Maps)
- Gestion des gains
- Statut de disponibilité

### Administrateur
- Gestion complète des utilisateurs
- Supervision des pharmacies
- Statistiques globales
- Configuration de l'application
- Gestion des retraits
- Support client

---

## ⚙️ Configuration

Les paramètres de l'application sont gérables depuis le panneau admin :

| Paramètre | Défaut | Description |
|-----------|--------|-------------|
| Frais livraison jour | 1 000 FCFA | Frais de 6h à 20h |
| Frais livraison nuit | 1 500 FCFA | Frais de 20h à 6h |
| Commission | 10% | % sur chaque commande |
| Mode maintenance | Off | Bloquer les accès |

---

## 🔒 Sécurité

- Authentification JWT (JSON Web Token)
- Mots de passe hashés avec bcrypt (salt rounds: 10)
- Middleware d'autorisation par rôle
- CORS configuré

---

## 📦 Technologies

| Technologie | Usage |
|-------------|-------|
| Node.js + Express | Serveur & API REST |
| JWT + bcryptjs | Authentification sécurisée |
| Multer | Upload d'images d'ordonnances |
| UUID | Génération d'identifiants uniques |
| Leaflet.js | Cartes interactives (livraison GPS) |
| Lucide Icons | Icônes UI |
| Service Worker | Mode hors-ligne (PWA) |

---

## 🗺️ Roadmap

- [ ] Notifications push (Web Push API)
- [ ] Paiement réel (Orange Money API)
- [ ] Application mobile (React Native)
- [ ] Système de recommandation de pharmacies
- [ ] Historique médical patient
- [ ] Chat temps réel pharmacien-patient

---

## 📄 Licence

MIT License – © 2024 Mohamed Mande / Ordonnance Direct Burkina Faso
