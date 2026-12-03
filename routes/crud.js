const express = require('express');
const pool = require('../db');

module.exports = (table, fields) => {
  const r = express.Router();
  const clean = (b) => fields.map((f) => (b[f] === '' || b[f] === undefined ? null : b[f]));
  const erro = (res, e) => res.status(500).json({ erro: e.message });

  r.get('/', async (req, res) => {
    try {
      let sql, p = [];
      if (table === 'clientes') sql = 'SELECT * FROM clientes ORDER BY nome';
      else {
        sql = `SELECT t.*, c.nome AS cliente_nome FROM ${table} t LEFT JOIN clientes c ON c.id=t.cliente_id`;
        if (req.user.cargo !== 'admin') { sql += ' WHERE t.consultor_id=$1'; p = [req.user.id]; }
        sql += ' ORDER BY t.id DESC';
      }
      res.json((await pool.query(sql, p)).rows);
    } catch (e) { erro(res, e); }
  });

  r.post('/', async (req, res) => {
    try {
      const v = [...clean(req.body), req.user.id];
      const cols = [...fields, 'consultor_id'];
      const ph = cols.map((_, i) => '$' + (i + 1));
      await pool.query(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${ph.join(',')})`, v);
      res.json({ ok: true });
    } catch (e) { erro(res, e); }
  });

  r.put('/:id', async (req, res) => {
    try {
      const set = fields.map((f, i) => `${f}=$${i + 1}`).join(',');
      const n = fields.length;
      const out = await pool.query(
        `UPDATE ${table} SET ${set} WHERE id=$${n + 1} AND ($${n + 2} OR consultor_id=$${n + 3})`,
        [...clean(req.body), req.params.id, req.user.cargo === 'admin', req.user.id]);
      if (!out.rowCount) return res.status(403).json({ erro: 'Sem permissão' });
      res.json({ ok: true });
    } catch (e) { erro(res, e); }
  });

  r.delete('/:id', async (req, res) => {
    try {
      const out = await pool.query(
        `DELETE FROM ${table} WHERE id=$1 AND ($2 OR consultor_id=$3)`,
        [req.params.id, req.user.cargo === 'admin', req.user.id]);
      if (!out.rowCount) return res.status(403).json({ erro: 'Sem permissão' });
      res.json({ ok: true });
    } catch (e) { erro(res, e); }
  });

  return r;
};
