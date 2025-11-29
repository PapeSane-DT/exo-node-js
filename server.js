const express = require('express');
const app = express();
app.use(express.json());
const mysql = require('mysql2');

// Connexion MySQL
const BDD = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Etudiant@2025",
    database: "magasin_db"
});

BDD.connect(err => {
    if (err) throw err;
    console.log("Connecté à la BDD");
});

// Route test
app.get('/', (req, res) => {
    res.send("Bienvenue");
});

// Création de la table
const requeteSql = `
CREATE TABLE IF NOT EXISTS produits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100),
    prix DECIMAL(10,2),
    quantite INT,
    categorie VARCHAR(50),
    date_ajout TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

BDD.query(requeteSql, (err) => {
    if (err) throw err;
    console.log("Table créée avec succès !");
});

// Ajouter un produit
app.post('/produits', (req, res) => {
    const { nom, prix, quantite, categorie, date_ajout } = req.body;

    const sql = "INSERT INTO produits (nom, prix, quantite, categorie, date_ajout) VALUES (?, ?, ?, ?, ?)";

    BDD.query(sql, [nom, prix, quantite, categorie, date_ajout], (err, resultat) => {
        if (err) throw err;

        res.status(201).json({
            id: resultat.insertId,
            nom,
            prix,
            quantite,
            categorie,
            date_ajout
        });
    });
});
// Afficher tous les produits
app.get('/produits', (req, res) => {
    const sql = "SELECT * FROM produits";

    BDD.query(sql, (err, resultat) => {
        if (err) throw err;

        res.json(resultat); 
    });
});


// Modifier un produit
app.put('/produits/:id', (req, res) => {
    const id = req.params.id;
    const { nom, prix, quantite, categorie, date_ajout } = req.body;

    const sql = "UPDATE produits SET nom=?, prix=?, quantite=?, categorie=?, date_ajout=? WHERE id=?";

    BDD.query(sql, [nom, prix, quantite, categorie, date_ajout, id], (err, resultat) => {
        if (err) throw err;

        if (resultat.affectedRows === 0) {
            return res.status(404).json({ message: "Produit non trouvé" });
        }

        res.json({ message: "Produit mis à jour avec succès", id });
    });
});

// Supprimer un produit
app.delete('/produits/:id', (req, res) => {
    const id = req.params.id;

    const sql = "DELETE FROM produits WHERE id=?";

    BDD.query(sql, [id], (err, resultat) => {
        if (err) throw err;

        if (resultat.affectedRows === 0) {
            return res.status(404).json({ message: "Produit non trouvé" });
        }

        res.json({ message: "Produit supprimé avec succès", id });
    });
});

// Lancement du serveur
app.listen(3000, () => {
    console.log("Serveur lancé sur http://localhost:3000");
});
