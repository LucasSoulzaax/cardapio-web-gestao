const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const token = (u) =>
  jwt.sign({ id: u.id, nome: u.nome, cargo: u.cargo }, process.env.JWT_SECRET, { expiresIn: '12h' });

router.get('/precisa-setup', async (req, res) => {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM usuarios');
  res.json({ setup: rows[0].n === 0 });
});

router.post('/setup', async (req, res) => {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM usuarios');
  if (rows[0].n > 0) return res.status(403).json({ erro: 'Setup já realizado' });
  const { nome, email, senha } = req.body;
  if (!nome || !email || !senha) return res.status(400).json({ erro: 'Preencha tudo' });
  const hash = await bcrypt.hash(senha, 10);
  const r = await pool.query(
    `INSERT INTO usuarios (nome,email,senha_hash,cargo) VALUES ($1,$2,$3,'admin') RETURNING *`,
    [nome, email.toLowerCase(), hash]);
  res.json({ token: token(r.rows[0]), nome, cargo: 'admin' });
});

router.post('/login', async (req, res) => {
  const { email, senha } = req.body;
  const r = await pool.query('SELECT * FROM usuarios WHERE email=$1 AND ativo=TRUE', [(email || '').toLowerCase()]);
  const u = r.rows[0];
  if (!u || !(await bcrypt.compare(senha || '', u.senha_hash)))
    return res.status(401).json({ erro: 'E-mail ou senha inválidos' });
  res.json({ token: token(u), nome: u.nome, cargo: u.cargo });
});

module.exports = router;
