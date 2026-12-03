let setup = false;
fetch(API_URL + '/api/auth/precisa-setup').then(r => r.json()).then(d => {
  setup = d.setup;
  if (setup) {
    document.getElementById('titulo').textContent = 'Criar administrador inicial';
    document.getElementById('lblNome').style.display = 'flex';
  }
}).catch(() => {
  document.getElementById('msg').textContent = 'Servidor acordando... aguarde 1 minuto e recarregue a página.';
});

document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = { email: email.value, senha: senha.value, nome: nome.value };
  try {
    const r = await fetch(API_URL + '/api/auth/' + (setup ? 'setup' : 'login'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const d = await r.json();
    if (!r.ok) return (document.getElementById('msg').textContent = d.erro);
    localStorage.setItem('token', d.token);
    localStorage.setItem('nome', d.nome);
    location = 'app.html';
  } catch {
    document.getElementById('msg').textContent = 'Não foi possível conectar ao servidor.';
  }
});
