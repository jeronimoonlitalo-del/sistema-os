const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const session = require("express-session");
const bodyParser = require("body-parser");
const path = require("path");

const app = express();
const db = new sqlite3.Database("./database.db");

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

app.use(session({
    secret: "segredo123",
    resave: false,
    saveUninitialized: true
}));

// Criar tabelas
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario TEXT,
        senha TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS clientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tipo TEXT,
        nome TEXT,
        documento TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS produtos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT,
        preco REAL
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS os (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cliente TEXT,
        produto TEXT,
        valor REAL,
        status TEXT
    )`);

    db.get("SELECT * FROM usuarios WHERE usuario = 'admin'", (err, row) => {
        if (!row) {
            db.run("INSERT INTO usuarios (usuario, senha) VALUES ('admin', '123456')");
        }
    });
});

// Middleware login
function verificarLogin(req, res, next) {
    if (!req.session.usuario) return res.redirect("/");
    next();
}

// LOGIN
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public/login.html"));
});

app.post("/login", (req, res) => {
    const { usuario, senha } = req.body;
    db.get("SELECT * FROM usuarios WHERE usuario = ? AND senha = ?", 
    [usuario, senha], (err, row) => {
        if (row) {
            req.session.usuario = usuario;
            res.redirect("/dashboard");
        } else {
            res.send("Login inválido");
        }
    });
});

// DASHBOARD
app.get("/dashboard", verificarLogin, (req, res) => {
    res.sendFile(path.join(__dirname, "public/dashboard.html"));
});

// CADASTRAR CLIENTE
app.post("/clientes", verificarLogin, (req, res) => {
    const { tipo, nome, documento } = req.body;
    db.run("INSERT INTO clientes (tipo, nome, documento) VALUES (?, ?, ?)",
    [tipo, nome, documento], () => {
        res.redirect("/dashboard");
    });
});

// CADASTRAR PRODUTO
app.post("/produtos", verificarLogin, (req, res) => {
    const { nome, preco } = req.body;
    db.run("INSERT INTO produtos (nome, preco) VALUES (?, ?)",
    [nome, preco], () => {
        res.redirect("/dashboard");
    });
});

// CADASTRAR OS
app.post("/os", verificarLogin, (req, res) => {
    const { cliente, produto, valor } = req.body;
    db.run("INSERT INTO os (cliente, produto, valor, status) VALUES (?, ?, ?, 'Aberta')",
    [cliente, produto, valor], () => {
        res.redirect("/dashboard");
    });
});

// RELATÓRIOS
app.get("/relatorio/clientes", verificarLogin, (req, res) => {
    db.all("SELECT * FROM clientes", (err, rows) => {
        res.json(rows);
    });
});

app.get("/relatorio/produtos", verificarLogin, (req, res) => {
    db.all("SELECT * FROM produtos", (err, rows) => {
        res.json(rows);
    });
});

app.get("/relatorio/os", verificarLogin, (req, res) => {
    db.all("SELECT * FROM os", (err, rows) => {
        rows = rows.map(os => ({
            ...os,
            status: os.status || "Aberta"
        }));
        res.json(rows);
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {

    console.log("Servidor rodando em http://localhost:3000");
});
