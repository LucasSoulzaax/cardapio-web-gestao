const router = require('express').Router();
const pool = require('../db');

router.get('/', async (req, res) => {
  const alvo = parseInt(req.query.consultor_id) || req.user.id;
  const proprio = alvo === req.user.id || req.user.cargo === 'admin';
  const { rows } = await pool.query(
    `SELECT r.*, c.nome AS cliente_nome, u.nome AS consultor_nome
     FROM reunioes r LEFT JOIN clientes c ON c.id=r.cliente_id
     JOIN usuarios u ON u.id=r.consultor_id
     WHERE r.consultor_id=$1 AND r.data_reuniao >= CURRENT_DATE - 1 AND r.status<>'cancelada'
     ORDER BY r.data_reuniao, r.hora_inicio`, [alvo]);
  res.json(proprio ? rows : rows.map((r) => ({
    id: r.id, consultor_id: r.consultor_id, consultor_nome: r.consultor_nome,
    data_reuniao: r.data_reuniao, hora_inicio: r.hora_inicio, hora_fim: r.hora_fim,
    titulo: 'Horário ocupado', status: r.status })));
});

router.post('/', async (req, res) => {
  const b = req.body;
  const consultor = parseInt(b.consultor_id) || req.user.id;
  if (!b.titulo || !b.data_reuniao || !b.hora_inicio || !b.hora_fim)
    return res.status(400).json({ erro: 'Preencha título, data e horários' });
  if (b.hora_fim <= b.hora_inicio) return res.status(400).json({ erro: 'Horário final deve ser maior que o inicial' });

  if (consultor !== req.user.id && req.user.cargo !== 'admin') {
    const u = await pool.query('SELECT pode_receber_agendamentos FROM usuarios WHERE id=$1', [consultor]);
    if (!u.rows[0]?.pode_receber_agendamentos)
      return res.status(403).json({ erro: 'Este consultor não habilitou agendamentos por outras pessoas' });
  }
  const conflito = await pool.query(
    `SELECT 1 FROM reunioes WHERE consultor_id=$1 AND data_reuniao=$2 AND status<>'cancelada'
     AND hora_inicio < $4 AND hora_fim > $3 LIMIT 1`,
    [consultor, b.data_reuniao, b.hora_inicio, b.hora_fim]);
  if (conflito.rowCount) return res.status(409).json({ erro: 'Horário já ocupado' });

  await pool.query(
    `INSERT INTO reunioes (cliente_id,consultor_id,criado_por,titulo,data_reuniao,hora_inicio,hora_fim,link_reuniao,observacoes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [b.cliente_id || null, consultor, req.user.id, b.titulo, b.data_reuniao, b.hora_inicio, b.hora_fim,
     b.link_reuniao || null, b.observacoes || null]);
  res.json({ ok: true });
});

router.delete('/:id', async (req, res) => {
  const r = await pool.query(
    `UPDATE reunioes SET status='cancelada' WHERE id=$1 AND ($2 OR consultor_id=$3 OR criado_por=$3)`,
    [req.params.id, req.user.cargo === 'admin', req.user.id]);
  if (!r.rowCount) return res.status(403).json({ erro: 'Sem permissão' });
  res.json({ ok: true });
});

module.exports = router;
