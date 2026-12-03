const token = localStorage.getItem('token');
if (!token) location = 'login.html';
document.getElementById('usuario').textContent = localStorage.getItem('nome') || '';

async function api(path, opt = {}) {
  const r = await fetch(API_URL + '/api/' + path, {
    method: opt.method || 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: opt.body ? JSON.stringify(opt.body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { localStorage.clear(); location = 'login.html'; }
  if (!r.ok) throw new Error(d.erro || 'Erro');
  return d;
}
const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => MAPA[c]);
const NIVEIS = ['baixa', 'media', 'alta', 'urgente'];
const CANAIS = ['', 'email', 'whatsapp', 'ambos'];

const TABS = {
  agenda: { titulo: 'Agenda', api: 'reunioes', agenda: true,
    fields: [
      { n: 'titulo', l: 'Título', req: 1 }, { n: 'cliente_id', l: 'Cliente', t: 'cliente' },
      { n: 'consultor_id', l: 'Consultor', t: 'consultor' },
      { n: 'data_reuniao', l: 'Data', t: 'date', req: 1 },
      { n: 'hora_inicio', l: 'Início', t: 'time', req: 1 }, { n: 'hora_fim', l: 'Fim', t: 'time', req: 1 },
      { n: 'link_reuniao', l: 'Link da reunião' }, { n: 'observacoes', l: 'Observações', t: 'textarea' } ],
    cols: ['data_reuniao', 'hora_inicio', 'hora_fim', 'titulo', 'cliente_nome', 'consultor_nome'] },
  clientes: { titulo: 'Clientes', api: 'clientes',
    fields: [{ n: 'nome', l: 'Nome', req: 1 }, { n: 'empresa', l: 'Empresa' }, { n: 'email', l: 'E-mail' },
      { n: 'telefone', l: 'Telefone' }, { n: 'observacoes', l: 'Observações', t: 'textarea' }],
    cols: ['nome', 'empresa', 'email', 'telefone'] },
  prioridades: { titulo: 'Prioridades', api: 'prioridades',
    fields: [{ n: 'titulo', l: 'Título', req: 1 }, { n: 'cliente_id', l: 'Cliente', t: 'cliente' },
      { n: 'nivel', l: 'Nível', t: 'select', o: NIVEIS }, { n: 'status', l: 'Status', t: 'select', o: ['aberta', 'em andamento', 'aguardando cliente', 'concluida'] },
      { n: 'prazo', l: 'Prazo', t: 'date' }, { n: 'descricao', l: 'Descrição', t: 'textarea' }],
    cols: ['titulo', 'cliente_nome', 'nivel', 'status', 'prazo'] },
  desalinhamentos: { titulo: 'Desalinhamentos', api: 'desalinhamentos',
    fields: [{ n: 'titulo', l: 'Título', req: 1 }, { n: 'cliente_id', l: 'Cliente', t: 'cliente' },
      { n: 'gravidade', l: 'Gravidade', t: 'select', o: ['baixa', 'media', 'alta'] },
      { n: 'status', l: 'Status', t: 'select', o: ['aberto', 'em tratativa', 'resolvido'] },
      { n: 'descricao', l: 'O que foi prometido / divergência', t: 'textarea' }, { n: 'solucao', l: 'Solução', t: 'textarea' }],
    cols: ['titulo', 'cliente_nome', 'gravidade', 'status'] },
  conversas: { titulo: 'Conversas', api: 'conversas',
    fields: [{ n: 'tema', l: 'Tema', req: 1 }, { n: 'cliente_id', l: 'Cliente', t: 'cliente' },
      { n: 'canal', l: 'Canal', t: 'select', o: ['WhatsApp', 'Crisp', 'Telefone', 'E-mail', 'Reunião'] },
      { n: 'resumo', l: 'Resumo', t: 'textarea' }, { n: 'proximos_passos', l: 'Próximos passos', t: 'textarea' }],
    cols: ['criado_em', 'tema', 'cliente_nome', 'canal', 'proximos_passos'] },
  lembretes: { titulo: 'Lembretes', api: 'lembretes',
    fields: [{ n: 'titulo', l: 'Título', req: 1 }, { n: 'cliente_id', l: 'Cliente', t: 'cliente' },
      { n: 'enviar_em', l: 'Enviar em', t: 'datetime-local', req: 1 },
      { n: 'canal', l: 'Canal (vazio = minha preferência)', t: 'select', o: CANAIS },
      { n: 'mensagem', l: 'Mensagem', t: 'textarea' }],
    cols: ['enviar_em', 'titulo', 'cliente_nome', 'canal', 'enviado', 'erro'] },
  perfil: { titulo: 'Meu perfil', perfil: true },
  usuarios: { titulo: 'Usuários', usuarios: true, admin: true },
};

let cache = { clientes: [], usuarios: [] };
let atual = 'agenda';
const menu = document.getElementById('menu');
const box = document.getElementById('conteudo');

function fmt(k, v) {
  if (v === null || v === undefined) return '';
  if (k === 'enviado') return v ? '✔ enviado' : 'pendente';
  if (k === 'enviar_em' || k === 'criado_em') return new Date(v).toLocaleString('pt-BR');
  if (k.startsWith('data') || k === 'prazo') return String(v).split('-').reverse().join('/');
  if (k.startsWith('hora')) return String(v).slice(0, 5);
  return esc(v);
}

function campo(f, val = '') {
  const req = f.req ? 'required' : '';
  const lab = `<label>${f.l}`;
  if (f.t === 'textarea') return `${lab}<textarea name='${f.n}' ${req}>${esc(val)}</textarea></label>`;
  let opts = null;
  if (f.t === 'select') opts = f.o.map((o) => `<option value='${o}'>${o || '(minha preferência)'}</option>`).join('');
  if (f.t === 'cliente') opts = `<option value=''>—</option>` + cache.clientes.map((c) => `<option value='${c.id}'>${esc(c.nome)}</option>`).join('');
  if (f.t === 'consultor') opts = cache.usuarios.map((u) => `<option value='${u.id}'>${esc(u.nome)}</option>`).join('');
  if (opts) return `${lab}<select name='${f.n}' ${req}>${opts}</select></label>`;
  return `${lab}<input name='${f.n}' type='${f.t || 'text'}' ${req}></label>`;
}

function montarMenu() {
  const cargo = JSON.parse(atob(token.split('.')[1])).cargo;
  menu.innerHTML = Object.entries(TABS)
    .filter(([, t]) => !t.admin || cargo === 'admin')
    .map(([k, t]) => `<button data-k='${k}' class='${k === atual ? 'ativo' : ''}'>${t.titulo}</button>`).join('');
  menu.querySelectorAll('button').forEach((b) => (b.onclick = () => { atual = b.dataset.k; montarMenu(); render(); }));
}

async function render() {
  const t = TABS[atual];
  if (t.perfil) return renderPerfil();
  if (t.usuarios) return renderUsuarios();
  cache.clientes = await api('clientes');
  cache.usuarios = await api('usuarios');
  const me = await api('usuarios/me');
  let filtro = '';
  let path = t.api;
  if (t.agenda) {
    const sel = window._alvo || me.id;
    path += '?consultor_id=' + sel;
    filtro = `<div class='card'><label>Ver agenda de:
      <select id='alvo'>${cache.usuarios.map((u) => `<option value='${u.id}' ${u.id == sel ? 'selected' : ''}>${esc(u.nome)}${u.pode_receber_agendamentos ? ' (aceita agendamentos)' : ''}</option>`).join('')}</select></label></div>`;
  }
  const rows = await api(path);
  box.innerHTML = `${filtro}
    <div class='card'><h3>Novo registro</h3><form id='f'>${t.fields.map((f) => campo(f)).join('')}
      <button class='btn'>Salvar</button></form><div class='msg' id='msg'></div></div>
    <div class='card tabela'><table><thead><tr>${t.cols.map((c) => `<th>${c.replace(/_/g, ' ')}</th>`).join('')}<th></th></tr></thead>
    <tbody>${rows.map((r) => `<tr>${t.cols.map((c) => `<td>${fmt(c, r[c])}</td>`).join('')}
      <td><button class='mini' data-del='${r.id}'>${t.agenda ? 'Cancelar' : 'Excluir'}</button></td></tr>`).join('') || `<tr><td colspan='9'>Nada por aqui ainda.</td></tr>`}</tbody></table></div>`;

  const form = document.getElementById('f');
  if (form.consultor_id) form.consultor_id.value = me.id;
  if (t.agenda) document.getElementById('alvo').onchange = (e) => { window._alvo = e.target.value; render(); };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(form));
    if (body.enviar_em) body.enviar_em = new Date(body.enviar_em).toISOString();
    try { await api(t.api, { method: 'POST', body }); render(); }
    catch (err) { document.getElementById('msg').textContent = err.message; }
  };
  box.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
    if (!confirm('Confirmar?')) return;
    try { await api(`${t.api}/${b.dataset.del}`, { method: 'DELETE' }); render(); } catch (err) { alert(err.message); }
  }));
}

async function renderPerfil() {
  const me = await api('usuarios/me');
  box.innerHTML = `<div class='card'><h3>${esc(me.nome)} — ${esc(me.email)}</h3>
    <form id='f'>
      <label>Receber lembretes por
        <select name='canal_lembrete'>${['email', 'whatsapp', 'ambos'].map((o) => `<option ${o === me.canal_lembrete ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
      <label>WhatsApp (com DDI, ex: 5585999999999) <input name='whatsapp' value='${esc(me.whatsapp || '')}'></label>
      <label>Permitir que outros consultores agendem na minha agenda
        <select name='pode_receber_agendamentos'><option value='false'>Não</option><option value='true' ${me.pode_receber_agendamentos ? 'selected' : ''}>Sim</option></select></label>
      <button class='btn'>Salvar</button></form><div class='msg' id='msg'></div></div>`;
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.target));
    b.pode_receber_agendamentos = b.pode_receber_agendamentos === 'true';
    await api('usuarios/me', { method: 'PUT', body: b });
    document.getElementById('msg').textContent = 'Salvo!';
  };
}

async function renderUsuarios() {
  const us = await api('usuarios');
  box.innerHTML = `<div class='card'><h3>Novo funcionário</h3><form id='f'>
    <label>Nome <input name='nome' required></label><label>E-mail <input name='email' type='email' required></label>
    <label>Senha inicial <input name='senha' type='password' required></label>
    <label>Cargo <select name='cargo'><option>consultor</option><option>admin</option></select></label>
    <button class='btn'>Criar</button></form><div class='msg' id='msg'></div></div>
    <div class='card tabela'><table><tr><th>Nome</th><th>E-mail</th><th>Cargo</th><th>Canal</th><th>Aceita agendamentos</th></tr>
    ${us.map((u) => `<tr><td>${esc(u.nome)}</td><td>${esc(u.email)}</td><td>${u.cargo}</td><td>${u.canal_lembrete}</td><td>${u.pode_receber_agendamentos ? 'Sim' : 'Não'}</td></tr>`).join('')}</table></div>`;
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault();
    try { await api('usuarios', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); renderUsuarios(); }
    catch (err) { document.getElementById('msg').textContent = err.message; }
  };
}

montarMenu();
render();
