const pool = require('./db');

async function enviarEmail(para, assunto, texto) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [para], subject: assunto, html: `<p>${texto}</p>` }),
  });
  if (!r.ok) throw new Error('Email: ' + (await r.text()));
}

async function enviarWhatsApp(numero, titulo, texto) {
  const r = await fetch(`https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.WHATSAPP_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: numero.replace(/\D/g, ''),
      type: 'template',
      template: {
        name: process.env.WHATSAPP_TEMPLATE,
        language: { code: 'pt_BR' },
        components: [{ type: 'body', parameters: [
          { type: 'text', text: titulo },
          { type: 'text', text: texto || '-' },
        ] }],
      },
    }),
  });
  if (!r.ok) throw new Error('WhatsApp: ' + (await r.text()));
}

async function processarLembretes() {
  const { rows } = await pool.query(
    `SELECT l.*, u.email, u.whatsapp, u.canal_lembrete FROM lembretes l
     JOIN usuarios u ON u.id = l.consultor_id
     WHERE l.enviado = FALSE AND l.enviar_em <= NOW()`
  );
  for (const l of rows) {
    const canal = l.canal || l.canal_lembrete || 'email';
    const erros = [];
    if (canal === 'email' || canal === 'ambos') {
      try { await enviarEmail(l.email, 'Lembrete: ' + l.titulo, l.mensagem || l.titulo); }
      catch (e) { erros.push(e.message); }
    }
    if (canal === 'whatsapp' || canal === 'ambos') {
      try {
        if (!l.whatsapp) throw new Error('Consultor sem WhatsApp cadastrado');
        await enviarWhatsApp(l.whatsapp, l.titulo, l.mensagem);
      } catch (e) { erros.push(e.message); }
    }
    await pool.query('UPDATE lembretes SET enviado=$1, erro=$2 WHERE id=$3',
      [erros.length === 0, erros.join(' | ') || null, l.id]);
  }
  return rows.length;
}

module.exports = { processarLembretes };
