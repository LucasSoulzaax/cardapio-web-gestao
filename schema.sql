CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  senha_hash TEXT NOT NULL,
  cargo VARCHAR(20) DEFAULT 'consultor',
  canal_lembrete VARCHAR(20) DEFAULT 'email',
  whatsapp VARCHAR(30),
  pode_receber_agendamentos BOOLEAN DEFAULT FALSE,
  ativo BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(160) NOT NULL,
  empresa VARCHAR(160),
  email VARCHAR(160),
  telefone VARCHAR(30),
  observacoes TEXT,
  consultor_id INTEGER REFERENCES usuarios(id),
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reunioes (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER REFERENCES clientes(id),
  consultor_id INTEGER NOT NULL REFERENCES usuarios(id),
  criado_por INTEGER NOT NULL REFERENCES usuarios(id),
  titulo VARCHAR(180) NOT NULL,
  data_reuniao DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fim TIME NOT NULL,
  status VARCHAR(30) DEFAULT 'agendada',
  link_reuniao TEXT,
  observacoes TEXT,
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prioridades (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER REFERENCES clientes(id),
  consultor_id INTEGER NOT NULL REFERENCES usuarios(id),
  titulo VARCHAR(180) NOT NULL,
  descricao TEXT,
  nivel VARCHAR(20) DEFAULT 'media',
  status VARCHAR(30) DEFAULT 'aberta',
  prazo DATE,
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS desalinhamentos (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER REFERENCES clientes(id),
  consultor_id INTEGER NOT NULL REFERENCES usuarios(id),
  titulo VARCHAR(180) NOT NULL,
  descricao TEXT,
  gravidade VARCHAR(20) DEFAULT 'media',
  status VARCHAR(30) DEFAULT 'aberto',
  solucao TEXT,
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversas (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER REFERENCES clientes(id),
  consultor_id INTEGER NOT NULL REFERENCES usuarios(id),
  tema VARCHAR(180) NOT NULL,
  canal VARCHAR(40),
  resumo TEXT,
  proximos_passos TEXT,
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lembretes (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER REFERENCES clientes(id),
  consultor_id INTEGER NOT NULL REFERENCES usuarios(id),
  titulo VARCHAR(180) NOT NULL,
  mensagem TEXT,
  enviar_em TIMESTAMPTZ NOT NULL,
  canal VARCHAR(20),
  enviado BOOLEAN DEFAULT FALSE,
  erro TEXT,
  criado_em TIMESTAMP DEFAULT NOW()
);
