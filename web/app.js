const $ = (selector) => document.querySelector(selector);
const formatNumber = (value) => new Intl.NumberFormat('pt-BR').format(value);
const formatTime = (value) => `${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 }).format(value)} ms`;

async function api(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.erro || 'Não foi possível concluir a operação.');
  return data;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function highlightedWord(word, prefix) {
  const item = el('span', 'word-mark');
  if (word.startsWith(prefix)) {
    item.append(el('strong', '', word.slice(0, prefix.length)), document.createTextNode(word.slice(prefix.length)));
  } else {
    item.textContent = word;
  }
  return item;
}

function resultHeader(title, detail, time) {
  const header = el('div', 'results-heading');
  const text = el('div');
  text.append(el('p', 'eyebrow', 'Resultado da consulta'), el('h3', '', title), el('p', 'results-detail', detail));
  header.append(text, el('span', 'time-badge', `Tempo ${formatTime(time)}`));
  return header;
}

function emptyResult(title, detail, time) {
  const wrap = el('div', 'result-empty result-empty-after');
  wrap.append(el('span', 'result-symbol', '∅'), el('h3', '', title), el('p', '', detail), el('span', 'time-badge', `Tempo ${formatTime(time)}`));
  return wrap;
}

function renderAutocomplete(data) {
  const target = $('#auto-results');
  target.replaceChildren();
  if (data.modo === 'palavra') {
    const found = data.resultado;
    target.append(resultHeader(found ? 'Palavra encontrada' : 'Palavra não encontrada', `Busca exata por “${data.termo}”`, data.tempo_ms));
    const state = el('div', `exact-result ${found ? 'found' : 'missing'}`);
    state.append(el('span', 'exact-icon', found ? '✓' : '×'), highlightedWord(data.termo, data.termo), el('span', 'exact-caption', found ? 'Existe na Trie' : 'Ainda não está na Trie'));
    target.append(state);
    return;
  }
  if (!data.resultado.length) {
    target.append(emptyResult('Nenhuma sugestão encontrada', `Não há palavras cadastradas com o prefixo “${data.termo}”.`, data.tempo_ms));
    return;
  }
  target.append(resultHeader(`${formatNumber(data.resultado.length)} ${data.resultado.length === 1 ? 'sugestão' : 'sugestões'}`, `Palavras iniciadas por “${data.termo}”`, data.tempo_ms));
  const list = el('ul', 'word-list');
  data.resultado.forEach((word) => {
    const row = el('li');
    row.append(highlightedWord(word, data.termo));
    list.append(row);
  });
  target.append(list);
}

function documentChip(name) {
  return el('span', 'document-chip', name);
}

function renderDocuments(data) {
  const target = $('#doc-results');
  target.replaceChildren();
  if (data.modo === 'palavra') {
    if (!data.resultado.length) {
      target.append(emptyResult('Nenhum documento encontrado', `O termo “${data.termo}” não está no índice.`, data.tempo_ms));
      return;
    }
    target.append(resultHeader(`${formatNumber(data.resultado.length)} ${data.resultado.length === 1 ? 'documento' : 'documentos'}`, `Arquivos que contêm “${data.termo}”`, data.tempo_ms));
    const list = el('ul', 'file-results');
    data.resultado.forEach((name) => list.append(el('li', '', name)));
    target.append(list);
    return;
  }
  const entries = Object.entries(data.resultado);
  if (!entries.length) {
    target.append(emptyResult('Nenhum termo encontrado', `O vocabulário não contém termos iniciados por “${data.termo}”.`, data.tempo_ms));
    return;
  }
  target.append(resultHeader(`${formatNumber(entries.length)} ${entries.length === 1 ? 'termo' : 'termos'}`, `Vocabulário iniciado por “${data.termo}”`, data.tempo_ms));
  const list = el('ul', 'term-results');
  entries.forEach(([word, files]) => {
    const row = el('li', 'term-row');
    const filesWrap = el('div', 'chip-wrap');
    files.forEach((file) => filesWrap.append(documentChip(file)));
    row.append(highlightedWord(word, data.termo), filesWrap);
    list.append(row);
  });
  target.append(list);
}

function setLoading(target) {
  target.replaceChildren(el('div', 'loading-state', 'Consultando…'));
}

function setError(target, message) {
  target.replaceChildren(el('div', 'error-state', message));
}

function connectSearch(formSelector, endpoint, targetSelector, render) {
  const form = $(formSelector);
  const target = $(targetSelector);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const termo = form.elements.termo.value.trim();
    if (!termo) return;
    const modo = form.elements.modo.value;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    setLoading(target);
    try {
      const data = await api(`${endpoint}?modo=${encodeURIComponent(modo)}&termo=${encodeURIComponent(termo)}`);
      render(data);
    } catch (error) {
      setError(target, error.message);
    } finally {
      button.disabled = false;
    }
  });
}

async function loadState() {
  try {
    const data = await api('/api/state');
    $('#auto-count').textContent = formatNumber(data.autocomplete_total);
    $('#doc-count').textContent = formatNumber(data.documentos.length);
    $('#stat-words').textContent = formatNumber(data.total_palavras);
    $('#stat-terms').textContent = formatNumber(data.termos_distintos);
    $('#stat-trie-words').textContent = formatNumber(data.palavras_trie);
    $('#stat-trie-time').textContent = formatTime(data.tempo_trie_ms);
    $('#stat-index-time').textContent = formatTime(data.tempo_indice_ms);
    const list = $('#document-list');
    list.replaceChildren();
    data.documentos.forEach((name) => list.append(el('li', '', name)));
  } catch (error) {
    $('#document-list').replaceChildren(el('li', 'error-text', 'Não foi possível carregar os documentos.'));
    $('#auto-results').replaceChildren(el('div', 'error-state', 'Não foi possível conectar ao servidor local.'));
    $('#doc-results').replaceChildren(el('div', 'error-state', 'Não foi possível conectar ao servidor local.'));
  }
}

connectSearch('#auto-form', '/api/autocomplete', '#auto-results', renderAutocomplete);
connectSearch('#doc-form', '/api/documentos', '#doc-results', renderDocuments);

$('#insert-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const input = $('#insert-input');
  const message = $('#insert-message');
  const palavra = input.value.trim();
  if (!palavra) return;
  const button = form.querySelector('button');
  button.disabled = true;
  message.textContent = 'Inserindo…';
  message.className = 'form-message';
  try {
    const data = await api('/api/autocomplete/inserir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ palavra }),
    });
    $('#auto-count').textContent = formatNumber(data.autocomplete_total);
    message.textContent = data.ja_existia ? `“${data.palavra}” já estava cadastrada.` : `“${data.palavra}” foi inserida na Trie.`;
    message.classList.add('success');
    input.value = '';
  } catch (error) {
    message.textContent = error.message;
    message.classList.add('error-text');
  } finally {
    button.disabled = false;
  }
});

loadState();
