const express= require('express');
const app=express();
app.use(express.json());
const mysql=require('mysql2');

const BDD=mysql.createConnection({
    root:"localhost",
    user:"root",
    password:"Etudiant@2025",
    dbname:"magasin_db"

});
BDD.connect((err)=>{
    if(err) throw(err)
    console.log('Connecté a la BDD');
})
app.get('/',(req,res)=>{
    res.send("Bienvenue");
})
const requeteSql=`
create table if not existes produits(
    id  INT auto_incremente primary key,
    nom  VARCHAR(100),  
    prix  DECIMAL(10,2), 
    quantite  INT,  
    categorie  VARCHAR(50), 
    date_ajout  TIMESTAMP, valeur par défaut CURRENT_TIMESTAMP 
);
`
BDD.query(requeteSql,(err)=>{
    console.log("Table créée avec succés !");
}) 
app.post('/produits',(req,res)=>{
    const nom= req.body.nom;
    const prix= req.body.prix;
    const quantite= req.body.quantite;
    const categorie= req.body.categorie;
    const   date_ajout = req.body.date_ajout;
    const sql= "insert into produits(nom,prix,quantite,categorie,date_ajout) values(?,?,?,?,?)";

    BDD.query(sql, [nom, prix,quantite, categorie, date_ajout], (err,resultat)=> {
    if(err) throw err;
    res.status(201).json({
        id:resultat.insertId,
        nom,
        prix,
        quantite,
        categorie,
        date_ajout
    });
})
app.put("/produits/:id", (req, res) => {
    const id = req.params.id;
    const { nom, prix, quantite, categorie,date_ajout } = req.body;

    const sql = "UPDATE Vehicule SET nom = ?, prix = ?, quantite = ?, categorie = ? WHERE id = ?";
    
    myBDD.query(sql, [  nom, prix, quantite, categorie,date_ajout,id], (err, resultat) => {
        if(err) throw err;
        if(resultat.affectedRows === 0){
            return res.status(404).json({ message: "Produits non trouvée" });
        }
        res.json({ message: "Produit mise à jour avec succès", id,nom, prix, quantite, categorie,date_ajout });
    });
});
// Supprimer un véhicule par son id
app.delete("/produits/:id", (req, res) => {
    const id = req.params.id;
    
    const sql = "DELETE FROM Vehicule WHERE id = ?";
    
    myBDD.query(sql, [id], (err, resultat) => {
        if(err) throw err;
        if(resultat.affectedRows === 0){
            return res.status(404).json({ message: "produits non trouvée" });
        }
        res.json({ message: "produit supprimée avec succès", id });
    });
});


})


app.listen(3000,()=>{
    console.log("Connexion au port :3000");
})
