/*
server.js
TP Gestion de Produits d'un Magasin
Tout le code doit être dans ce fichier.
*/

const express = require('express');
const mysql = require('mysql2/promise');

const app = express();
app.use(express.json());

// Configuration de la base de données (modifie si besoin)
const dbConfig = {
host: 'localhost',
user: 'root',
password: '', // <-- mettre le mot de passe MySQL si nécessaire
database: 'magasin_db',
waitForConnections: true,
connectionLimit: 10,
queueLimit: 0
};

let pool;

async function initDb() {
try {
pool = mysql.createPool(dbConfig);
// Vérifier la connexion
const conn = await pool.getConnection();
await conn.ping();
conn.release();
console.log('Connexion à la base de données MySQL réussie.');
} catch (err) {
console.error('Erreur de connexion à la base de données:', err.message);
process.exit(1);
}
}

// Route d'accueil simple
app.get('/', (req, res) => {
res.json({ message: "API Gestion Produits - serveur en marche" });
});

/* -------------------------------
Étape 2 : Ajouter un Produit
POST /produits
---------------------------------*/
app.post('/produits', async (req, res) => {
try {
const { nom, prix, quantite, categorie } = req.body;

```
// Validations
if (!nom || prix === undefined || quantite === undefined || !categorie) {
  return res.status(400).json({ erreur: 'Tous les champs (nom, prix, quantite, categorie) sont obligatoires.' });
}
if (isNaN(prix) || Number(prix) <= 0) {
  return res.status(400).json({ erreur: 'Le prix doit être un nombre strictement supérieur à 0.' });
}
if (!Number.isInteger(Number(quantite)) || Number(quantite) < 0) {
  return res.status(400).json({ erreur: 'La quantité doit être un entier supérieur ou égal à 0.' });
}

const sql = 'INSERT INTO produits (nom, prix, quantite, categorie) VALUES (?, ?, ?, ?)';
const params = [nom, Number(prix).toFixed(2), Number(quantite), categorie];

const [result] = await pool.execute(sql, params);
const insertedId = result.insertId;

const [rows] = await pool.execute('SELECT * FROM produits WHERE id = ?', [insertedId]);

res.status(201).json({ message: 'Produit ajouté avec succès.', produit: rows[0] });
```

} catch (err) {
console.error('POST /produits erreur:', err);
res.status(500).json({ erreur: "Erreur serveur lors de l'ajout du produit." });
}
});

/* -------------------------------
Étape 3.1 : Lister tous les produits
GET /produits
---------------------------------*/
app.get('/produits', async (req, res) => {
try {
const [rows] = await pool.execute('SELECT * FROM produits ORDER BY id ASC');
res.json(rows);
} catch (err) {
console.error('GET /produits erreur:', err);
res.status(500).json({ erreur: "Erreur serveur lors de la récupération des produits." });
}
});

/* -------------------------------
Étape 3.2 : Obtenir un produit par id
GET /produits/:id
---------------------------------*/
app.get('/produits/:id', async (req, res) => {
try {
const id = Number(req.params.id);
if (!Number.isInteger(id) || id <= 0) {
return res.status(400).json({ erreur: "Identifiant invalide." });
}

```
const [rows] = await pool.execute('SELECT * FROM produits WHERE id = ?', [id]);
if (rows.length === 0) return res.status(404).json({ erreur: "Produit non trouvé." });

res.json(rows[0]);
```

} catch (err) {
console.error('GET /produits/:id erreur:', err);
res.status(500).json({ erreur: "Erreur serveur lors de la récupération du produit." });
}
});

/* -------------------------------
Étape 3.3 : Recherche multicritère
GET /produits/recherche
Query params optionnels:

* categorie
* prix_min
* prix_max
* en_stock (true => quantite > 0)
  ---------------------------------*/
  app.get('/produits/recherche', async (req, res) => {
  try {
  const { categorie, prix_min, prix_max, en_stock } = req.query;

```
let sql = 'SELECT * FROM produits';
```

```
const conditions = [];
const params = [];

if (categorie) {
  conditions.push('categorie = ?');
  params.push(categorie);
}
if (prix_min !== undefined) {
  if (isNaN(prix_min)) return res.status(400).json({ erreur: 'prix_min doit être un nombre.' });
  conditions.push('prix >= ?');
  params.push(Number(prix_min));
}
if (prix_max !== undefined) {
  if (isNaN(prix_max)) return res.status(400).json({ erreur: 'prix_max doit être un nombre.' });
  conditions.push('prix <= ?');
  params.push(Number(prix_max));
}
if (en_stock === 'true') {
  conditions.push('quantite > 0');
} else if (en_stock !== undefined && en_stock !== 'false') {
  // si en_stock présent mais pas 'true'/'false'
  return res.status(400).json({ erreur: 'en_stock doit être "true" ou "false" si fourni.' });
}

if (conditions.length > 0) {
  sql += ' WHERE ' + conditions.join(' AND ');
}

sql += ' ORDER BY id ASC';

const [rows] = await pool.execute(sql, params);
res.json(rows);
```

} catch (err) {
console.error('GET /produits/recherche erreur:', err);
res.status(500).json({ erreur: "Erreur serveur lors de la recherche des produits." });
}
});

/* -------------------------------
Étape 4 : Modifier un produit
PUT /produits/:id
Le corps peut contenir une ou plusieurs des propriétés: nom, prix, quantite, categorie
On applique les mêmes validations que pour l'ajout (si champ présent).
---------------------------------*/
app.put('/produits/:id', async (req, res) => {
try {
const id = Number(req.params.id);
if (!Number.isInteger(id) || id <= 0) {
return res.status(400).json({ erreur: 'Identifiant invalide.' });
}

```
const { nom, prix, quantite, categorie } = req.body;

// Vérifier qu'au moins un champ est fourni
if (nom === undefined && prix === undefined && quantite === undefined && categorie === undefined) {
  return res.status(400).json({ erreur: 'Au moins un champ (nom, prix, quantite, categorie) doit être fourni pour la modification.' });
}

const updates = [];
const params = [];

if (nom !== undefined) {
  if (!nom) return res.status(400).json({ erreur: 'Le nom ne peut pas être vide.' });
  updates.push('nom = ?');
  params.push(nom);
}
if (prix !== undefined) {
  if (isNaN(prix) || Number(prix) <= 0) return res.status(400).json({ erreur: 'Le prix doit être un nombre strictement supérieur à 0.' });
  updates.push('prix = ?');
  params.push(Number(prix).toFixed(2));
}
if (quantite !== undefined) {
  if (!Number.isInteger(Number(quantite)) || Number(quantite) < 0) return res.status(400).json({ erreur: 'La quantité doit être un entier supérieur ou égal à 0.' });
  updates.push('quantite = ?');
  params.push(Number(quantite));
}
if (categorie !== undefined) {
  if (!categorie) return res.status(400).json({ erreur: 'La catégorie ne peut pas être vide.' });
  updates.push('categorie = ?');
  params.push(categorie);
}

if (updates.length === 0) {
  return res.status(400).json({ erreur: 'Aucune modification valide fournie.' });
}

params.push(id);
const sql = `UPDATE produits SET ${updates.join(', ')} WHERE id = ?`;
const [result] = await pool.execute(sql, params);

if (result.affectedRows === 0) {
  return res.status(404).json({ erreur: 'Produit non trouvé.' });
}

const [rows] = await pool.execute('SELECT * FROM produits WHERE id = ?', [id]);
res.json({ message: 'Produit modifié avec succès.', produit: rows[0] });
```

} catch (err) {
console.error('PUT /produits/:id erreur:', err);
res.status(500).json({ erreur: "Erreur serveur lors de la modification du produit." });
}
});

/* -------------------------------
Étape 5 : Supprimer un produit
DELETE /produits/:id
Règle métier : on ne peut supprimer que si quantite === 0
---------------------------------*/
app.delete('/produits/:id', async (req, res) => {
try {
const id = Number(req.params.id);
if (!Number.isInteger(id) || id <= 0) {
return res.status(400).json({ erreur: 'Identifiant invalide.' });
}

```
// Vérifier existence et quantité
const [rows] = await pool.execute('SELECT quantite FROM produits WHERE id = ?', [id]);
if (rows.length === 0) return res.status(404).json({ erreur: 'Produit non trouvé.' });

const { quantite } = rows[0];
if (quantite > 0) {
  return res.status(400).json({ erreur: "Suppression interdite : la quantité du produit doit être égale à 0 pour pouvoir le supprimer." });
}

const [result] = await pool.execute('DELETE FROM produits WHERE id = ?', [id]);
if (result.affectedRows === 0) {
  return res.status(500).json({ erreur: "Impossible de supprimer le produit." });
}

res.json({ message: 'Produit supprimé avec succès.' });
```

} catch (err) {
console.error('DELETE /produits/:id erreur:', err);
res.status(500).json({ erreur: "Erreur serveur lors de la suppression du produit." });
}
});

/* -------------------------------
Étape 6 : Statistiques
GET /statistiques
total_produits
total_articles_en_stock
valeur_stock_fcfa
prix_moyen_fcfa (arrondi à l'entier)
produits_rupture_stock
---------------------------------*/
app.get('/statistiques', async (req, res) => {
try {
const sql = `       SELECT
        COUNT(*) AS total_produits,
        COALESCE(SUM(quantite), 0) AS total_articles_en_stock,
        COALESCE(SUM(prix * quantite), 0) AS valeur_stock_fcfa,
        COALESCE(ROUND(AVG(prix)), 0) AS prix_moyen_fcfa,
        COALESCE(SUM(CASE WHEN quantite = 0 THEN 1 ELSE 0 END), 0) AS produits_rupture_stock
      FROM produits
    `;

```
const [rows] = await pool.execute(sql);
res.json(rows[0]);
```

} catch (err) {
console.error('GET /statistiques erreur:', err);
res.status(500).json({ erreur: "Erreur serveur lors du calcul des statistiques." });
}
});

/* -------------------------------
Démarrage du serveur
---------------------------------*/
const PORT = 3000;

initDb().then(() => {
app.listen(PORT, () => {
console.log(`Serveur démarré sur le port ${PORT}. Accéder à http://localhost:${PORT}`);
});
}).catch(err => {
console.error('Impossible d'initialiser la DB:', err);
process.exit(1);
});
-- magasin.sql
-- Script de création de la base de données et insertion des données de test

DROP DATABASE IF EXISTS magasin_db;
CREATE DATABASE magasin_db CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE magasin_db;

CREATE TABLE produits (
id INT AUTO_INCREMENT PRIMARY KEY,
nom VARCHAR(100) NOT NULL,
prix DECIMAL(10,2) NOT NULL, -- en FCFA
quantite INT NOT NULL,
categorie VARCHAR(50) NOT NULL,
date_ajout TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Données de test
INSERT INTO produits (nom, prix, quantite, categorie) VALUES
('Cahier 100 pages', 500.00, 50, 'Fourniture'),
('Stylo bleu', 150.00, 100, 'Fourniture'),
('Sac à dos', 15000.00, 20, 'Accessoire'),
('Règle 30cm', 200.00, 0, 'Fourniture'),
('Calculatrice scientifique', 8000.00, 15, 'Électronique'),
('Crayon HB', 100.00, 200, 'Fourniture');
{
    "name": "tp-gestion-produits-magasin",
    "version": "1.0.0",
    "description": "TP Node.js - API REST pour la gestion des produits d'un magasin",
    "main": "server.js",
    "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
    },
    "author": "",
    "license": "ISC",
    "dependencies": {
    "express": "^4.18.2",
    "mysql2": "^3.3.0"
    },
    "devDependencies": {
    "nodemon": "^2.0.22"
    }
    }
    