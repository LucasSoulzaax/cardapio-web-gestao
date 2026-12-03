const router = require('express').Router();
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { adminOnly } = require('../middleware');

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id,nome,email,cargo,pode_receber_agendamentos,canal_lembrete,whatsapp FROM usuarios WHERE ativo=TRUE ORDER BY nome');
  res.json(rows);
});

router.get('/me', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id,nome,email,cargo,canal_lembrete,whatsapp,pode_receber_agendamentos FROM usuarios WHERE id=$1', [req.user.id]);
  res.json(rows[0]);
});

router.post('/', adminOnly, async (req, res) => {
  const { nome, email, senha, cargo } = req.body;
  if (!nome || !email || !senha) return res.status(400).json({ erro: 'Preencha nome, e-mail e senha' });
  try {
    const hash = await bcrypt.hash(senha, 10);
    await pool.query('INSERT INTO usuarios (nome,email,senha_hash,cargo) VALUES ($1,$2,$3,$4)',
      [nome, email.toLowerCase(), hash, cargo === 'admin' ? 'admin' : 'consultor']);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ erro: 'E-mail já cadastrado' });
  }
});

router.put('/me', async (req, res) => {
  const { canal_lembrete, whatsapp, pode_receber_agendamentos } = req.body;
  const canal = ['email', 'whatsapp', 'ambos'].includes(canal_lembrete) ? canal_lembrete : 'email';
  await pool.query(
    'UPDATE usuarios SET canal_lembrete=$1, whatsapp=$2, pode_receber_agendamentos=$3 WHERE id=$4',
    [canal, whatsapp || null, !!pode_receber_agendamentos, req.user.id]);
  res.json({ ok: true });
});

module.exports = router;
