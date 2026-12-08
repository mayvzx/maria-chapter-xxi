import T from './conteudo.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...filhos) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...filhos);
  return n;
};
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

/* textos */
document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = T[n.dataset.t]; });
$('#papel').append(
  ...T.carta.map((p) => el('p', { textContent: p })),
  el('p', { className: 'ass', textContent: T.despedida }, el('span', { textContent: T.assinatura })),
);

/* "Abrir meu presente" e atalho das escolhas */
function irPara(id) {
  const alvo = document.getElementById(id);
  alvo.scrollIntoView({ behavior: calmo.matches ? 'auto' : 'smooth' });
  alvo.focus({ preventScroll: true });
}
$('.capa .botao').addEventListener('click', (e) => { e.preventDefault(); irPara('carta'); });
$('#flutuante').addEventListener('click', (e) => { e.preventDefault(); irPara('escolhas'); });

/* catálogo */
let catalogo;
try {
  const r = await fetch('galeria.json');
  if (!r.ok) throw new Error(r.status);
  catalogo = await r.json();
} catch (erro) {
  $('.colecao .nota').textContent = 'A coleção não carregou. Recarrega a página.';
  throw erro;
}
const porId = new Map(catalogo.map((r) => [r.id, r]));
const rotulo = (r) => `${r.modelo} · ${r.paleta}`;
const imagem = (r, lado) => r.imagens.find((i) => i.lado === lado);

/* escolhas: localStorage com reserva em memória */
const CHAVE = 'maria-chapter-xxi:escolhas';
let escolhas = [];
function ler() {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    if (Array.isArray(v)) escolhas = [...new Set(v)].filter((id) => porId.has(id));
  } catch { /* segue só em memória */ }
}
function gravar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(escolhas)); } catch { /* segue só em memória */ }
}
ler();
function alternar(id) {
  escolhas = escolhas.includes(id) ? escolhas.filter((x) => x !== id) : [...escolhas, id];
  gravar();
  pintar();
}
function marcar(botao, id) {
  const sim = escolhas.includes(id);
  const r = porId.get(id);
  botao.setAttribute('aria-pressed', sim);
  botao.textContent = sim ? T.curtida : T.curtir;
  botao.setAttribute('aria-label', `${botao.textContent}: ${r.nome}, ${rotulo(r)}`);
}

/* cards: um por direção; o card acompanha a variante vista por último */
const cards = [];
function criarCard(variantes, inicial = variantes[0], paletaFixa) {
  const c = { variantes, atual: inicial, paletaFixa };
  c.img = el('img', { width: 1440, height: 1100, loading: 'lazy', decoding: 'async' });
  c.foto = el('button', { type: 'button', className: 'foto' }, c.img);
  c.nome = el('h4');
  c.info = el('p');
  c.ver = el('button', { type: 'button', className: 'botao', textContent: T.verPeca });
  c.curtir = el('button', { type: 'button', className: 'botao curtir' });
  c.foto.onclick = () => abrir(c, c.foto);
  c.ver.onclick = () => abrir(c, c.ver);
  c.curtir.onclick = () => alternar(c.atual.id);
  cards.push(c);
  return el('li', {}, el('article', { className: 'card' }, c.foto,
    el('div', { className: 'card-texto' }, c.nome, c.info, el('div', { className: 'card-botoes' }, c.ver, c.curtir))));
}
function pintarCard(c) {
  const r = c.atual;
  const f = imagem(r, 'frente');
  if (c.img.getAttribute('src') !== f.src) { c.img.src = f.src; c.img.alt = f.alt; }
  c.nome.textContent = r.nome;
  c.info.textContent = rotulo(r);
  c.foto.setAttribute('aria-label', `${T.verPeca}: ${r.nome}, ${rotulo(r)}`);
  c.ver.setAttribute('aria-label', c.foto.getAttribute('aria-label'));
  marcar(c.curtir, r.id);
}

const daSecao = (s) => catalogo.filter((r) => r.secao === s);
const favoritos = daSecao('favoritos');
for (const nome of new Set(favoritos.map((r) => r.nome))) {
  $('#c-destaques').append(criarCard(favoritos.filter((r) => r.nome === nome)));
}
const rosas = daSecao('rosa');
for (const paleta of new Set(rosas.map((r) => r.paleta))) {
  $('#c-rosa').append(criarCard(rosas, rosas.find((r) => r.paleta === paleta), paleta));
}
daSecao('blusa').forEach((r) => $('#c-blusa').append(criarCard([r])));
daSecao('extras').forEach((r) => $('#c-extras').append(criarCard([r])));
// o bloco "Outras estampas" começa fechado: as fotos carregam assim mesmo, sem pressa
document.querySelectorAll('#c-extras img').forEach((i) => { i.loading = 'eager'; i.fetchPriority = 'low'; });

/* carrosséis: parados até a pessoa mexer */
document.querySelectorAll('.trilho').forEach((trilho) => {
  const lista = trilho.querySelector('.carrossel');
  const nome = trilho.querySelector('h3').textContent;
  const [ant, prox] = [['‹', 'Voltar', -1], ['›', 'Avançar', 1]].map(([s, a, d]) => {
    const b = el('button', { type: 'button', className: 'icone', textContent: s });
    b.setAttribute('aria-label', `${a} em ${nome}`);
    b.onclick = () => {
      const [um, dois] = lista.children;
      const passo = dois ? dois.offsetLeft - um.offsetLeft : lista.clientWidth;
      lista.scrollBy({ left: d * passo });
    };
    return b;
  });
  const setas = trilho.querySelector('.setas');
  setas.append(ant, prox);
  const atualizar = () => {
    const max = lista.scrollWidth - lista.clientWidth;
    setas.hidden = max < 4;
    ant.disabled = lista.scrollLeft < 4;
    prox.disabled = lista.scrollLeft > max - 4;
  };
  lista.addEventListener('scroll', atualizar, { passive: true });
  new ResizeObserver(atualizar).observe(lista);
});

/* lista de escolhas */
function textoLista() {
  const itens = escolhas.map((id) => {
    const r = porId.get(id);
    return `• ${r.nome} — ${r.modelo} — ${r.paleta}`;
  });
  return `${T.aberturaLista}:\n\n${itens.join('\n')}`;
}
let escolhasNaTela = false;
let capaNaTela = true;
function pintarFlutuante() {
  const f = $('#flutuante');
  f.hidden = !escolhas.length || escolhasNaTela || capaNaTela;
  f.textContent = `♥ ${T.escolhas} (${escolhas.length})`;
}
function pintar() {
  cards.forEach(pintarCard);
  $('#conta').textContent = escolhas.length;
  $('#vazio').hidden = escolhas.length > 0;
  $('#acoes').hidden = !escolhas.length;
  $('#status').textContent = '';
  $('#manual').hidden = true;
  $('#lista').replaceChildren(...escolhas.map((id) => {
    const r = porId.get(id);
    const f = imagem(r, 'frente');
    const mini = el('button', { type: 'button', className: 'mini' }, el('img', { src: f.src, alt: '', width: 1440, height: 1100, loading: 'lazy' }));
    mini.setAttribute('aria-label', `${T.verPeca}: ${r.nome}, ${rotulo(r)}`);
    mini.onclick = () => abrir({ variantes: variantesDe(r), atual: r }, mini);
    const tirar = el('button', { type: 'button', className: 'remover', textContent: T.remover });
    tirar.setAttribute('aria-label', `${T.remover} ${r.nome}, ${rotulo(r)}`);
    tirar.onclick = () => {
      const i = escolhas.indexOf(id);
      alternar(id);
      const resto = document.querySelectorAll('.remover');
      (resto[Math.min(i, resto.length - 1)] || $('#escolhas')).focus({ preventScroll: true });
    };
    return el('li', {}, mini, el('div', { className: 'txt' }, el('strong', { textContent: r.nome }), rotulo(r)), tirar);
  }));
  pintarFlutuante();
  if (visor.open) marcar($('#v-curtir'), atual().id);
}
const variantesDe = (r) => catalogo.filter((x) => x.nome === r.nome && x.secao === r.secao)
  .concat(r.secao === 'rosa' ? rosas.filter((x) => x.nome !== r.nome) : []);

new IntersectionObserver(([e]) => { escolhasNaTela = e.isIntersecting; pintarFlutuante(); }).observe($('#escolhas'));
new IntersectionObserver(([e]) => { capaNaTela = e.intersectionRatio > 0.5; pintarFlutuante(); }, { threshold: [0, 0.5, 1] }).observe($('.capa'));
addEventListener('storage', (e) => { if (e.key === CHAVE) { ler(); pintar(); } });

/* compartilhar e copiar */
const podeCompartilhar = typeof navigator.share === 'function';
$('#compartilhar').hidden = !podeCompartilhar;
if (!podeCompartilhar) $('#acoes').append(el('p', { className: 'nota', textContent: T.semFolha }));
$('#compartilhar').onclick = async () => {
  $('#status').textContent = '';
  try {
    await navigator.share({ text: textoLista() });
  } catch (e) {
    if (e.name !== 'AbortError') mostrarManual(T.semFolha);
  }
};
function mostrarManual(aviso) {
  const m = $('#manual');
  $('#status').textContent = aviso;
  m.value = textoLista();
  m.hidden = false;
  m.focus();
  m.select();
  m.setSelectionRange(0, m.value.length);
}
$('#copiar').onclick = async () => {
  try {
    await navigator.clipboard.writeText(textoLista());
    $('#manual').hidden = true;
    $('#status').textContent = T.copiada;
  } catch {
    mostrarManual(T.copiaManual);
  }
};

/* visor */
const visor = $('#visor');
const palco = $('#palco');
const foto = $('#v-img');
const LADOS = ['frente', 'costas'];
let sessao, vista = 0, origem, rolagem = 0;
let z = 1, x = 0, y = 0;
const atual = () => sessao.atual;

function aplicar() {
  // limita o arrasto à área realmente ocupada pela foto (object-fit: contain)
  const W = palco.clientWidth, H = palco.clientHeight;
  const base = Math.min(W / 1440, H / 1100);
  const mx = Math.max(0, (1440 * base * z - W) / 2);
  const my = Math.max(0, (1100 * base * z - H) / 2);
  x = Math.min(mx, Math.max(-mx, x));
  y = Math.min(my, Math.max(-my, y));
  foto.style.transform = z === 1 ? '' : `translate(${x}px, ${y}px) scale(${z})`;
  const amp = z > 1;
  palco.classList.toggle('ampliado', amp);
  $('#v-zoom').textContent = amp ? '−' : '+';
  $('#v-zoom').setAttribute('aria-pressed', amp);
  $('#v-zoom').setAttribute('aria-label', amp ? 'Reduzir foto' : 'Ampliar foto');
}
// amplia mantendo parado o ponto (px, py), medido a partir do centro do palco
function zoomPara(nz, px = 0, py = 0) {
  nz = Math.min(4, Math.max(1, nz));
  x = px - (px - x) * (nz / z);
  y = py - (py - y) * (nz / z);
  z = nz;
  if (z < 1.02) { z = 1; x = y = 0; }
  aplicar();
}
const semZoom = () => { z = 1; x = y = 0; aplicar(); };

function opcoes(caixa, titulo, campo) {
  const valores = [...new Set(sessao.variantes.map((r) => r[campo]))];
  caixa.hidden = valores.length < 2;
  caixa.setAttribute('aria-label', titulo);
  caixa.replaceChildren(...valores.map((v) => {
    const b = el('button', { type: 'button', textContent: v });
    b.dataset.v = v;
    b.onclick = () => {
      const outro = campo === 'modelo' ? 'paleta' : 'modelo';
      sessao.atual = sessao.variantes.find((r) => r[campo] === v && r[outro] === atual()[outro])
        || sessao.variantes.find((r) => r[campo] === v);
      mostrar();
    };
    return b;
  }));
}
function mostrar() {
  const r = atual();
  const i = imagem(r, LADOS[vista]);
  semZoom();
  $('#v-nome').textContent = r.nome;
  $('#v-info').textContent = rotulo(r);
  if (foto.getAttribute('src') !== i.src) {
    foto.classList.add('trocando');
    foto.onload = foto.onerror = () => foto.classList.remove('trocando');
    foto.src = i.src;
    foto.alt = i.alt;
  }
  $('#v-indice').textContent = `${vista + 1} de 2`;
  [...$('#v-vistas').children].forEach((b, n) => b.setAttribute('aria-pressed', n === vista));
  [['#v-modelos', 'modelo'], ['#v-cores', 'paleta']].forEach(([s, campo]) => {
    [...$(s).children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === r[campo]));
  });
  marcar($('#v-curtir'), r.id);
  // deixa a outra vista pronta
  new Image().src = imagem(r, LADOS[1 - vista]).src;
}
const trocarVista = (n) => { vista = (n + 2) % 2; mostrar(); };

$('#v-vistas').append(...LADOS.map((l, n) => el('button', { type: 'button', textContent: T[l], onclick: () => trocarVista(n) })));

function abrir(card, quem) {
  sessao = card;
  origem = quem;
  vista = 0;
  opcoes($('#v-modelos'), T.modelagem, 'modelo');
  opcoes($('#v-cores'), T.cor, 'paleta');
  rolagem = scrollY;
  document.body.style.top = `-${rolagem}px`;
  document.body.classList.add('travado');
  visor.showModal();
  mostrar();
  $('#v-fechar').focus();
}
visor.addEventListener('close', () => {
  document.body.classList.remove('travado');
  document.body.style.top = '';
  scrollTo({ top: rolagem, behavior: 'instant' });
  if (cards.includes(sessao)) {
    // na comparação rosa, cada card mantém a própria cor
    if (sessao.paletaFixa) {
      sessao.atual = sessao.variantes.find((r) => r.modelo === sessao.atual.modelo && r.paleta === sessao.paletaFixa);
    }
    pintarCard(sessao);
  }
  // a miniatura pode ter sido recriada ou removida
  (origem.isConnected ? origem : $('#escolhas')).focus({ preventScroll: true });
  pointers.clear();
});
$('#v-fechar').onclick = () => visor.close();
$('#v-ant').onclick = () => trocarVista(vista - 1);
$('#v-prox').onclick = () => trocarVista(vista + 1);
$('#v-zoom').onclick = () => (z > 1 ? semZoom() : zoomPara(2.5));
$('#v-curtir').onclick = () => alternar(atual().id);
addEventListener('resize', () => { if (visor.open) aplicar(); });

visor.addEventListener('keydown', (e) => {
  const seta = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (seta && z > 1) { x += seta[0] * 60; y += seta[1] * 60; aplicar(); }
  else if (e.key === 'ArrowLeft') trocarVista(vista - 1);
  else if (e.key === 'ArrowRight') trocarVista(vista + 1);
  else if (e.key === '+' || e.key === '=') zoomPara(z * 1.4);
  else if (e.key === '-') zoomPara(z / 1.4);
  else return;
  e.preventDefault();
});

/* gestos: pinça, arrasto, toque duplo e swipe. Com zoom, o arrasto move a foto. */
const pointers = new Map();
let gesto = null, ultimoToque = 0;
const centro = (e) => {
  const b = palco.getBoundingClientRect();
  return [e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2];
};
const par = () => {
  const [a, b] = [...pointers.values()];
  return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
};
palco.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  palco.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, centro(e));
  if (pointers.size === 1) gesto = { inicio: centro(e), pinca: false };
  else if (pointers.size === 2) { gesto.pinca = true; gesto.par = par(); }
});
palco.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  const antes = pointers.get(e.pointerId);
  const agora = centro(e);
  pointers.set(e.pointerId, agora);
  if (pointers.size === 2) {
    const p = par();
    x += p.m[0] - gesto.par.m[0];
    y += p.m[1] - gesto.par.m[1];
    zoomPara(z * (p.d / (gesto.par.d || p.d)), ...p.m);
    gesto.par = p;
  } else if (z > 1) {
    x += agora[0] - antes[0];
    y += agora[1] - antes[1];
    aplicar();
  }
});
function soltar(e) {
  if (!pointers.has(e.pointerId)) return;
  const fim = centro(e);
  pointers.delete(e.pointerId);
  if (pointers.size || !gesto || gesto.pinca || e.type === 'pointercancel') return;
  const dx = fim[0] - gesto.inicio[0], dy = fim[1] - gesto.inicio[1];
  if (Math.hypot(dx, dy) < 10) {
    if (e.timeStamp - ultimoToque < 300) { z > 1 ? semZoom() : zoomPara(2.5, ...fim); ultimoToque = 0; }
    else ultimoToque = e.timeStamp;
  } else if (z === 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
    trocarVista(vista + (dx < 0 ? 1 : -1));
  }
}
palco.addEventListener('pointerup', soltar);
palco.addEventListener('pointercancel', soltar);
// Safari: impede que a pinça amplie a página inteira
['gesturestart', 'gesturechange'].forEach((t) => visor.addEventListener(t, (e) => e.preventDefault()));
palco.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
palco.addEventListener('wheel', (e) => { e.preventDefault(); zoomPara(z * Math.exp(-e.deltaY / 300), ...centro(e)); }, { passive: false });

pintar();
