const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  try {
    req.user = jwt.verify(h.replace('Bearer ', ''), process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ erro: 'Sessão inválida' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.cargo !== 'admin') return res.status(403).json({ erro: 'Apenas administrador' });
  next();
}

module.exports = { auth, adminOnly };
