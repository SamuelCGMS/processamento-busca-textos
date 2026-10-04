const $ = (selector) => document.querySelector(selector);
const formatNumber = (value) => new Intl.NumberFormat('pt-BR').format(value);
const formatTime = (value) => `${new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 4, maximumFractionDigits: 4
}).format(value)} ms`;

const tabs = Array.from(document.querySelectorAll('.tab-pill'));
const wordModes = Array.from(document.querySelectorAll('.word-mode'));
let currentView = 'prefixo';
let wordMode = 'prefixo';
let searchTimer;
let searchController;

async function api(url, options) {
  // Pedimos os dados ao Python e devolvemos o resultado para quem atualiza a tela.
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.erro || 'Não foi possível concluir a operação.');
  return data;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  // O conteúdo entra como texto, para o navegador não tratá-lo como HTML.
  if (text !== undefined) node.textContent = text;
  return node;
}

function highlightedWord(word, prefix) {
  const node = el('span', 'word-result');
  if (word.startsWith(prefix)) {
    node.append(el('strong', 'font-semibold text-blue-600', word.slice(0, prefix.length)));
    node.append(document.createTextNode(word.slice(prefix.length)));
  } else {
    node.textContent = word;
  }
  return node;
}

function card() {
  return el('article', 'bg-white border border-slate-200/75 rounded-2xl p-5 shadow-2xs transition-all hover:border-slate-300');
}

function showMessage(title, detail) {
  const item = card();
  item.append(el('h2', 'text-sm font-semibold text-slate-900', title));
  item.append(el('p', 'text-xs text-slate-500 leading-relaxed mt-2', detail));
  $('#resultsList').replaceChildren(item);
}

function showEmptyState(title, detail, icon = 'search') {
  const item = el('div', 'empty-state');
  const symbol = el('span', 'empty-state-icon material-symbols-outlined', icon);
  symbol.setAttribute('aria-hidden', 'true');
  const content = el('div', 'empty-state-content');
  content.append(el('h2', 'empty-state-title', title));
  content.append(el('p', 'empty-state-description', detail));
  item.append(symbol, content);
  $('#resultsList').replaceChildren(item);
}

function showInitialState() {
  // A orientação acompanha a aba e o tipo de busca escolhido.
  const mode = currentView === 'cadastradas' ? wordMode : currentView;
  let title;
  let detail;
  if (currentView === 'cadastradas') {
    title = mode === 'prefixo' ? 'Explore as palavras cadastradas' : 'Confira se a palavra está cadastrada';
    detail = mode === 'prefixo'
      ? 'Digite um prefixo para listar as palavras que começam com ele.'
      : 'Digite a palavra completa para verificar se ela está na lista.';
  } else {
    title = mode === 'prefixo' ? 'Encontre palavras e documentos' : 'Busque uma palavra exata';
    detail = mode === 'prefixo'
      ? 'Digite uma palavra ou o começo dela para ver sugestões e encontrar documentos.'
      : 'Digite a palavra completa para ver em quais documentos ela aparece.';
  }
  showEmptyState(title, detail, mode === 'prefixo' ? 'manage_search' : 'search');
}

function setSummary(count, kind, data) {
  const text = `${formatNumber(count)} ${kind} para ${data.modo === 'prefixo' ? 'prefixo' : 'palavra exata'} `;
  $('#resultsSummaryText').replaceChildren(
    document.createTextNode(text),
    el('span', 'font-mono text-slate-700 font-medium', `“${data.termo}”`)
  );
  $('#searchTimeVal').textContent = formatTime(data.tempo_ms);
}

function renderSuggestions(matches, prefix) {
  const target = $('#suggestionsContainer');
  target.replaceChildren();
  if (currentView !== 'prefixo' || !Object.keys(matches).length) return;
  target.append(el('span', 'text-slate-400 font-medium mr-1 text-[11px]', 'Sugestões:'));
  Object.entries(matches).forEach(([word, files]) => {
    const chip = el('button', 'chip-item cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200/75 text-slate-700 hover:border-blue-300 hover:text-blue-600 transition-colors shadow-2xs');
    chip.type = 'button';
    chip.append(highlightedWord(word, prefix));
    chip.append(el('span', 'text-[10px] text-slate-400 font-mono', `${files.length} ${files.length === 1 ? 'doc' : 'docs'}`));
    chip.addEventListener('click', () => {
      $('#searchInput').value = word;
      showView('palavra');
      $('#searchInput').focus();
    });
    target.append(chip);
  });
}

function renderDocuments(data) {
  const matches = data.modo === 'prefixo' ? data.resultado : { [data.termo]: data.resultado };
  renderSuggestions(matches, data.termo);

  // Um arquivo pode aparecer em várias palavras do prefixo; mostramos um único card.
  const documents = new Map();
  Object.entries(matches).forEach(([word, files]) => {
    files.forEach((file) => {
      if (!documents.has(file)) documents.set(file, []);
      documents.get(file).push(word);
    });
  });
  setSummary(documents.size, documents.size === 1 ? 'documento' : 'documentos', data);
  $('#resultsList').replaceChildren();
  if (!documents.size) {
    const suggestion = data.modo === 'prefixo' ? 'Tente outra palavra ou outro prefixo.' : 'Tente outra palavra completa.';
    showEmptyState('Nenhum documento encontrado', `${suggestion} As buscas usam os termos que ficaram após remover as stopwords.`, 'search_off');
    return;
  }

  Array.from(documents).sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).forEach(([file, words]) => {
    const item = card();
    const header = el('div', 'result-card-header flex items-center justify-between mb-2');
    const name = el('div', 'flex items-center gap-2');
    const icon = el('span', 'material-symbols-outlined text-[19px] text-slate-400', 'description');
    icon.setAttribute('aria-hidden', 'true');
    name.append(icon, el('h2', 'result-name text-sm font-semibold text-slate-900', file));
    header.append(name, el('span', 'bg-slate-100/80 text-slate-500 font-mono text-xs px-2.5 py-1 rounded-md font-medium', `${words.length} ${words.length === 1 ? 'termo encontrado' : 'termos encontrados'}`));
    const detail = el('p', 'text-xs text-slate-600 leading-relaxed font-normal');
    detail.append(document.createTextNode('Palavras encontradas neste documento: '));
    words.forEach((word, index) => {
      if (index) detail.append(document.createTextNode(' '));
      detail.append(el('mark', 'word-result bg-blue-50 text-blue-600 font-medium px-1.5 py-0.5 rounded border border-blue-100/60', word));
    });
    item.append(header, detail);
    $('#resultsList').append(item);
  });
}

function renderWords(data) {
  if (data.modo === 'palavra') {
    setSummary(data.resultado ? 1 : 0, data.resultado ? 'palavra encontrada' : 'palavras encontradas', data);
    if (data.resultado) {
      showMessage('Palavra cadastrada', `“${data.termo}” está na lista de palavras cadastradas.`);
    } else {
      showEmptyState('Palavra não cadastrada', `“${data.termo}” ainda não foi cadastrada. Use Inserir Palavra para adicioná-la.`, 'search_off');
    }
    return;
  }
  setSummary(data.resultado.length, data.resultado.length === 1 ? 'palavra' : 'palavras', data);
  if (!data.resultado.length) {
    showEmptyState('Nenhuma palavra encontrada', 'Tente outro prefixo ou use Inserir Palavra para cadastrar uma nova palavra.', 'search_off');
    return;
  }
  const item = card();
  item.append(el('h2', 'text-sm font-semibold text-slate-900 mb-3', 'Palavras com esse prefixo'));
  const list = el('ul', 'flex flex-wrap gap-2');
  data.resultado.forEach((word) => {
    const row = el('li', 'word-result bg-blue-50/80 border border-blue-100/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-700');
    row.append(highlightedWord(word, data.termo));
    list.append(row);
  });
  item.append(list);
  $('#resultsList').replaceChildren(item);
}

async function search() {
  clearTimeout(searchTimer);
  // Cancelamos a busca anterior para uma resposta atrasada não trocar o resultado atual.
  if (searchController) searchController.abort();
  const controller = new AbortController();
  searchController = controller;
  const term = $('#searchInput').value.trim();
  $('#suggestionsContainer').replaceChildren();
  $('#searchTimeVal').textContent = '—';
  $('#resultsSummary').hidden = !term;
  if (!term) {
    $('#resultsArea').setAttribute('aria-busy', 'false');
    $('#resultsSummaryText').textContent = '';
    showInitialState();
    return;
  }
  $('#resultsArea').setAttribute('aria-busy', 'true');
  $('#resultsSummaryText').textContent = 'Buscando…';
  $('#resultsList').replaceChildren();
  const mode = currentView === 'cadastradas' ? wordMode : currentView;
  // O cadastro tem sua própria rota, pois suas palavras ficam separadas dos documentos.
  const route = currentView === 'cadastradas' ? '/api/autocomplete' : '/api/documentos';
  try {
    const data = await api(`${route}?${new URLSearchParams({ modo: mode, termo: term })}`, { signal: controller.signal });
    if (controller.signal.aborted) return;
    if (currentView === 'cadastradas') renderWords(data);
    else renderDocuments(data);
  } catch (error) {
    if (controller.signal.aborted) return;
    $('#resultsSummaryText').textContent = 'Não foi possível buscar';
    showMessage('Confira o servidor', 'Não foi possível concluir a busca. Verifique se o servidor está aberto e tente novamente pressionando Enter.');
  } finally {
    if (searchController === controller) $('#resultsArea').setAttribute('aria-busy', 'false');
  }
}

function showView(view) {
  // Ao trocar de aba, ajustamos os controles e as estatísticas ao tipo de consulta.
  currentView = view;
  tabs.forEach((tab) => {
    const active = tab.dataset.view === view;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active) $('#searchPanel').setAttribute('aria-labelledby', tab.id);
  });
  $('#wordControls').hidden = view !== 'cadastradas';
  $('#suggestionsContainer').hidden = view === 'cadastradas';
  $('#suggestionsContainer').classList.toggle('invisible', view === 'palavra');
  $('#documentStats').hidden = view === 'cadastradas';
  $('#wordStats').hidden = view !== 'cadastradas';
  hideTooltip();
  $('#queryTimeHelp').dataset.helpSection = view === 'cadastradas'
    ? 'Parte I • Tempo de consulta' : 'Item 3.9 • Estatísticas obrigatórias';
  const mode = view === 'cadastradas' ? wordMode : view;
  const scope = view === 'cadastradas' ? 'nas palavras cadastradas' : 'nos documentos';
  $('#searchLabel').textContent = `Buscar por ${mode === 'prefixo' ? 'prefixo' : 'palavra exata'} ${scope}`;
  $('#searchInput').placeholder = mode === 'prefixo' ? 'Digite um termo ou prefixo...' : 'Digite uma palavra completa...';
  search();
}

function updateRegisteredTotal(total) {
  $('#registeredTotal').textContent = `${formatNumber(total)} ${total === 1 ? 'palavra cadastrada' : 'palavras cadastradas'}`;
  $('#statRegisteredWords').textContent = formatNumber(total);
  $('#statRegisteredTrie').textContent = formatNumber(total);
}

async function loadState() {
  try {
    // As contagens e os tempos vêm do servidor, em vez de ficar fixos no HTML.
    const state = await api('/api/state');
    $('#statDocs').textContent = formatNumber(state.documentos.length);
    $('#statTokens').textContent = formatNumber(state.total_palavras);
    $('#statTerms').textContent = formatNumber(state.termos_distintos);
    $('#statTrieWords').textContent = formatNumber(state.palavras_trie);
    $('#statTrieTime').textContent = formatTime(state.tempo_trie_ms);
    $('#statIndexTime').textContent = formatTime(state.tempo_indice_ms);
    updateRegisteredTotal(state.autocomplete_total);
  } catch (error) {
    $('#stateError').hidden = false;
    $('#stateError').textContent = 'Não foi possível carregar as estatísticas. Confira o servidor e recarregue a página.';
    $('#registeredTotal').textContent = 'Total indisponível';
  }
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => showView(tab.dataset.view));
  tab.addEventListener('keydown', (event) => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    showView(tabs[next].dataset.view);
    tabs[next].focus();
  });
});

wordModes.forEach((button) => {
  button.addEventListener('click', () => {
    wordMode = button.dataset.wordMode;
    wordModes.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    showView('cadastradas');
  });
});

$('#searchInput').addEventListener('input', () => {
  clearTimeout(searchTimer);
  if (searchController) searchController.abort();
  // Esperamos uma pausa curta na digitação para evitar várias buscas seguidas.
  searchTimer = setTimeout(search, 180);
});
$('#searchForm').addEventListener('submit', (event) => {
  event.preventDefault();
  search();
});
$('#clearInputBtn').addEventListener('click', () => {
  $('#searchInput').value = '';
  search();
  $('#searchInput').focus();
});

const tooltip = $('#statsTooltip');
let tooltipTarget;
let pinnedTooltip;
let tooltipTimer;

function hideTooltip() {
  clearTimeout(tooltipTimer);
  if (tooltipTarget) tooltipTarget.removeAttribute('aria-describedby');
  tooltip.hidden = true;
  tooltipTarget = null;
  pinnedTooltip = null;
}

function positionTooltip() {
  if (!tooltipTarget) return;
  // Mantemos a dica dentro da tela, mesmo quando o número fica perto das bordas.
  const target = tooltipTarget.getBoundingClientRect();
  const box = tooltip.getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  const height = document.documentElement.clientHeight;
  const left = Math.max(12, Math.min(target.left + target.width / 2 - box.width / 2, width - box.width - 12));
  const above = target.top - box.height - 10 >= 12;
  const top = above ? target.top - box.height - 10 : target.bottom + 10;
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${Math.max(12, Math.min(top, height - box.height - 12))}px`;
  tooltip.style.setProperty('--arrow-left', `${Math.max(16, Math.min(target.left + target.width / 2 - left, box.width - 16))}px`);
  tooltip.dataset.placement = above ? 'above' : 'below';
}

function showTooltip(button) {
  clearTimeout(tooltipTimer);
  if (tooltipTarget && tooltipTarget !== button) hideTooltip();
  tooltipTarget = button;
  $('#tooltipSection').textContent = button.dataset.helpSection || 'Item 3.9 • Estatísticas obrigatórias';
  $('#tooltipTitle').textContent = button.dataset.helpTitle;
  const value = button.dataset.helpValue ? $(button.dataset.helpValue).textContent : '';
  $('#tooltipValue').hidden = !value;
  $('#tooltipValue').textContent = value === '—' ? 'Ainda não há uma medição disponível.' : `Valor: ${value}`;
  $('#tooltipDescription').textContent = button.dataset.helpText;
  button.setAttribute('aria-describedby', 'statsTooltip');
  tooltip.hidden = false;
  positionTooltip();
}

function scheduleTooltipClose() {
  if (pinnedTooltip || document.activeElement === tooltipTarget) return;
  tooltipTimer = setTimeout(hideTooltip, 150);
}

document.querySelectorAll('.stat-help').forEach((button) => {
  button.addEventListener('pointerenter', () => showTooltip(button));
  button.addEventListener('pointerleave', scheduleTooltipClose);
  button.addEventListener('focus', () => showTooltip(button));
  button.addEventListener('blur', () => {
    if (!pinnedTooltip) hideTooltip();
  });
  button.addEventListener('click', () => {
    // O clique mantém a dica aberta, permitindo ler as explicações também no celular.
    if (pinnedTooltip === button) {
      hideTooltip();
    } else {
      showTooltip(button);
      pinnedTooltip = button;
    }
  });
});
tooltip.addEventListener('pointerenter', () => clearTimeout(tooltipTimer));
tooltip.addEventListener('pointerleave', scheduleTooltipClose);
document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('.stat-help, #statsTooltip')) hideTooltip();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') hideTooltip();
});
window.addEventListener('resize', positionTooltip);
window.addEventListener('scroll', positionTooltip, { passive: true });

$('#insertWordBtn').addEventListener('click', () => {
  $('#insertForm').reset();
  $('#insertStatus').textContent = '';
  $('#insertDialog').showModal();
});
$('#closeInsertBtn').addEventListener('click', () => $('#insertDialog').close());
$('#cancelInsertBtn').addEventListener('click', () => $('#insertDialog').close());
$('#insertForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const word = $('#newWord').value.trim();
  if (!word || /\s/.test(word)) {
    $('#insertStatus').textContent = 'Digite somente uma palavra, sem espaços.';
    $('#newWord').focus();
    return;
  }
  // Bloqueamos o botão durante o envio para evitar cliques repetidos.
  $('#saveWordBtn').disabled = true;
  $('#insertStatus').textContent = 'Inserindo…';
  try {
    const data = await api('/api/autocomplete/inserir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ palavra: word })
    });
    $('#insertStatus').textContent = data.ja_existia ? `“${data.palavra}” já estava cadastrada.` : `“${data.palavra}” foi cadastrada.`;
    updateRegisteredTotal(data.autocomplete_total);
    if (currentView === 'cadastradas') search();
  } catch (error) {
    $('#insertStatus').textContent = 'Não foi possível inserir. Confira o servidor e tente novamente.';
  } finally {
    $('#saveWordBtn').disabled = false;
  }
});

loadState();
showView('prefixo');
