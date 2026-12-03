require('dotenv').config();
const express = require('express');
const { auth } = require('./middleware');
const crud = require('./routes/crud');
const { processarLembretes } = require('./notify');

const app = express();

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', process.env.FRONTEND_URL || '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json());

app.get('/', (req, res) => res.send('API Gestão Cardápio Web no ar'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/usuarios', auth, require('./routes/usuarios'));
app.use('/api/reunioes', auth, require('./routes/reunioes'));
app.use('/api/clientes', auth, crud('clientes', ['nome', 'empresa', 'email', 'telefone', 'observacoes']));
app.use('/api/prioridades', auth, crud('prioridades', ['cliente_id', 'titulo', 'descricao', 'nivel', 'status', 'prazo']));
app.use('/api/desalinhamentos', auth, crud('desalinhamentos', ['cliente_id', 'titulo', 'descricao', 'gravidade', 'status', 'solucao']));
app.use('/api/conversas', auth, crud('conversas', ['cliente_id', 'tema', 'canal', 'resumo', 'proximos_passos']));
app.use('/api/lembretes', auth, crud('lembretes', ['cliente_id', 'titulo', 'mensagem', 'enviar_em', 'canal']));

app.get('/api/cron/lembretes', async (req, res) => {
  if (req.query.key !== process.env.CRON_KEY) return res.status(403).json({ erro: 'Chave inválida' });
  res.json({ processados: await processarLembretes() });
});

setInterval(() => processarLembretes().catch(console.error), 60 * 1000);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Rodando na porta ' + port));
