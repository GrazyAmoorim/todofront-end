// ===== Configuração =====
// Troque pela URL do seu backend na Vercel (sem barra no final)
const API_PRODUCAO = 'https://todo-backend-m5i3-qhjwdx8oa-grazyamoorims-projects.vercel.app';
const API_URL = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? 'http://localhost:3000'
  : API_PRODUCAO;

// ===== Estado =====
let tarefas = [];
let filtro = 'todas';
let editandoId = null;

const $ = (seletor) => document.querySelector(seletor);
const lista = $('#lista');
const mensagem = $('#mensagem');
const dialogo = $('#dialogo');

// ===== API =====
async function api(caminho, opcoes = {}) {
  const resposta = await fetch(API_URL + caminho, {
    headers: { 'Content-Type': 'application/json' },
    ...opcoes,
  });
  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => ({}));
    throw new Error(corpo.erro || 'Algo deu errado. Tente novamente.');
  }
  return resposta.status === 204 ? null : resposta.json();
}

function avisar(texto, erro = false) {
  mensagem.textContent = texto;
  mensagem.classList.toggle('erro', erro);
}

// ===== Visualizar (READ) =====
async function carregar() {
  try {
    avisar('Folheando o caderno...');
    tarefas = await api('/tarefas');
    avisar('');
    desenhar();
  } catch (e) {
    avisar('Não consegui carregar as tarefas. Confira a URL do backend. (' + e.message + ')', true);
  }
}

function desenhar() {
  const visiveis = tarefas.filter((t) =>
    filtro === 'todas' ? true : filtro === 'concluidas' ? t.concluida : !t.concluida
  );

  const pendentes = tarefas.filter((t) => !t.concluida).length;
  $('#contador').textContent = `${pendentes} a fazer · ${tarefas.length - pendentes} feitas`;

  lista.replaceChildren();

  if (!visiveis.length) {
    const vazio = document.createElement('p');
    vazio.className = 'vazio';
    vazio.textContent = tarefas.length
      ? 'Nada por aqui neste filtro.'
      : 'O caderno está em branco. Escreva a primeira tarefa acima.';
    lista.append(vazio);
    return;
  }

  visiveis.forEach((t) => lista.append(criarNota(t)));
}

function criarNota(t) {
  const nota = document.createElement('article');
  nota.className = `nota ${t.cor}${t.concluida ? ' concluida' : ''}`;

  const titulo = document.createElement('h3');
  const textoTitulo = document.createElement('span');
  textoTitulo.textContent = t.titulo;
  titulo.append(textoTitulo);
  nota.append(titulo);

  const descricao = document.createElement('p');
  descricao.textContent = t.descricao || '';
  nota.append(descricao);

  const acoes = document.createElement('div');
  acoes.className = 'acoes';
  acoes.append(
    botao(t.concluida ? 'Reabrir' : 'Marcar feita', () => alternar(t)),
    botao('Editar', () => abrirEdicao(t)),
    botao('Excluir', () => excluir(t), 'excluir')
  );
  nota.append(acoes);
  return nota;
}

function botao(texto, aoClicar, classe = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texto;
  if (classe) b.className = classe;
  b.addEventListener('click', aoClicar);
  return b;
}

// ===== Criar (CREATE) =====
$('#form-nova').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const form = evento.target;
  const dados = {
    titulo: form.titulo.value,
    descricao: form.descricao.value,
    cor: form.cor.value,
  };
  try {
    const nova = await api('/tarefas', { method: 'POST', body: JSON.stringify(dados) });
    tarefas.unshift(nova);
    form.reset();
    avisar('Tarefa adicionada.');
    desenhar();
  } catch (e) {
    avisar(e.message, true);
  }
});

// ===== Editar (UPDATE) =====
function abrirEdicao(t) {
  editandoId = t.id;
  $('#edit-titulo').value = t.titulo;
  $('#edit-descricao').value = t.descricao || '';
  document.querySelector(`input[name="edit-cor"][value="${t.cor}"]`).checked = true;
  dialogo.showModal();
}

$('#cancelar-edicao').addEventListener('click', () => dialogo.close());

$('#form-editar').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const dados = {
    titulo: $('#edit-titulo').value,
    descricao: $('#edit-descricao').value,
    cor: document.querySelector('input[name="edit-cor"]:checked').value,
  };
  try {
    const atualizada = await api(`/tarefas/${editandoId}`, { method: 'PUT', body: JSON.stringify(dados) });
    tarefas = tarefas.map((t) => (t.id === editandoId ? atualizada : t));
    dialogo.close();
    avisar('Tarefa atualizada.');
    desenhar();
  } catch (e) {
    avisar(e.message, true);
    dialogo.close();
  }
});

async function alternar(t) {
  try {
    const atualizada = await api(`/tarefas/${t.id}`, {
      method: 'PUT',
      body: JSON.stringify({ concluida: !t.concluida }),
    });
    tarefas = tarefas.map((x) => (x.id === t.id ? atualizada : x));
    avisar('');
    desenhar();
  } catch (e) {
    avisar(e.message, true);
  }
}

// ===== Excluir (DELETE) =====
async function excluir(t) {
  if (!confirm(`Excluir "${t.titulo}"?`)) return;
  try {
    await api(`/tarefas/${t.id}`, { method: 'DELETE' });
    tarefas = tarefas.filter((x) => x.id !== t.id);
    avisar('Tarefa excluída.');
    desenhar();
  } catch (e) {
    avisar(e.message, true);
  }
}

// ===== Filtros =====
document.querySelectorAll('.filtro').forEach((b) =>
  b.addEventListener('click', () => {
    filtro = b.dataset.filtro;
    document.querySelectorAll('.filtro').forEach((x) => x.classList.toggle('ativo', x === b));
    desenhar();
  })
);

carregar();
