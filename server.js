const express = require('express');
const app = express();
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const session = require('express-session');

// Configurações
app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: 'segredo123',
    resave: false,
    saveUninitialized: true
}));

// Banco SQLite
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) console.log(err);
    else console.log('Banco SQLite conectado');
});

// Criar tabelas se não existirem
db.serialize(()=>{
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
        numero INTEGER,
        cliente TEXT,
        produto TEXT,
        valor REAL,
        status TEXT
    )`);
});

// Login simples
app.get('/login', (req,res)=>{
    res.sendFile(path.join(__dirname,'public/login.html'));
});
app.post('/login',(req,res)=>{
    const {usuario,senha} = req.body;
    if(usuario==='admin' && senha==='123456'){
        req.session.user = usuario;
        res.redirect('/');
    }else{
        res.send('Usuário ou senha incorretos');
    }
});

// Logout
app.get('/logout',(req,res)=>{
    req.session.destroy();
    res.redirect('/login');
});

// Middleware para proteger rotas
function checkLogin(req,res,next){
    if(req.session.user) next();
    else res.redirect('/login');
}

// Dashboard
app.get('/', checkLogin, (req,res)=>{
    res.sendFile(path.join(__dirname,'public/dashboard.html'));
});

// Cadastrar Cliente
app.post('/clientes', checkLogin, (req,res)=>{
    const {tipo,nome,documento} = req.body;
    db.run(`INSERT INTO clientes (tipo,nome,documento) VALUES (?,?,?)`, [tipo,nome,documento], function(err){
        if(err) console.log(err);
        res.sendStatus(200);
    });
});

// Cadastrar Produto
app.post('/produtos', checkLogin, (req,res)=>{
    const {nome,preco} = req.body;
    db.run(`INSERT INTO produtos (nome,preco) VALUES (?,?)`, [nome,preco], function(err){
        if(err) console.log(err);
        res.sendStatus(200);
    });
});

// Criar OS com número sequencial
app.post('/os', checkLogin, (req,res)=>{
    const {cliente,produto,valor} = req.body;
    db.get(`SELECT MAX(numero) as max FROM os`, (err,row)=>{
        if(err) console.log(err);
        const proximoNumero = (row.max || 0) + 1;
        db.run(`INSERT INTO os (numero,cliente,produto,valor,status) VALUES (?,?,?,?,?)`,
        [proximoNumero,cliente,produto,valor,'Aberta'], function(err){
            if(err) console.log(err);
            res.json({numero:proximoNumero});
        });
    });
});

// Finalizar OS
app.get('/os/finalizar/:id', checkLogin, (req,res)=>{
    const id = req.params.id;
    db.run(`UPDATE os SET status='Finalizada' WHERE id=?`, [id], function(err){
        if(err) console.log(err);
        res.sendStatus(200);
    });
});

// Relatórios
app.get('/relatorio/clientes', checkLogin, (req,res)=>{
    db.all(`SELECT * FROM clientes`, (err,rows)=>{
        if(err) console.log(err);
        res.json(rows);
    });
});
app.get('/relatorio/produtos', checkLogin, (req,res)=>{
    db.all(`SELECT * FROM produtos`, (err,rows)=>{
        if(err) console.log(err);
        res.json(rows);
    });
});
app.get('/relatorio/os', checkLogin, (req,res)=>{
    db.all(`SELECT * FROM os`, (err,rows)=>{
        if(err) console.log(err);
        res.json(rows);
    });
});

// Servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT,()=>{
    console.log(`Servidor rodando na porta ${PORT}`);
});
