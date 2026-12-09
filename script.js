// ============================================================
// 1. BANCO DE DADOS LOCAL DAS MÚSICAS
// ============================================================
// Aqui você pode colar os links do Spotify de cada música.
// O script extrai o ID da faixa automaticamente.
// Exemplo de URL válida:
// https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT
// ============================================================

const musicas = [
  { titulo: "Tubarões (Ao Vivo)", artista: "Diego & Victor Hugo", spotifyUrl: "" },
  { titulo: "Olha Onde Eu Tô", artista: "Ana Castela", spotifyUrl: "" },
  { titulo: "Me Ama ou Me Larga (Ao Vivo)", artista: "Simone Mendes", spotifyUrl: "" },
  { titulo: "Opa Cadê Eu (Ao Vivo)", artista: "Clayton & Romário", spotifyUrl: "" },
  { titulo: "Arruma Um Bão", artista: "Israel & Rodolffo", spotifyUrl: "" },
  { titulo: "Ai Que Vontade", artista: "Bruno & Marrone", spotifyUrl: "" },
  { titulo: "Mentirosa (Ao Vivo)", artista: "Hugo & Guilherme feat. Wesley Safadão", spotifyUrl: "" },
  { titulo: "Vai Lá (Ao Vivo)", artista: "Maiara & Maraisa", spotifyUrl: "" },
  { titulo: "Última Saudade (Ao Vivo)", artista: "Henrique & Juliano", spotifyUrl: "" },
  { titulo: "Clone (Ao Vivo)", artista: "Luan Santana", spotifyUrl: "" },
  { titulo: "Dubai (Ao Vivo)", artista: "Zé Neto & Cristiano", spotifyUrl: "" },
  { titulo: "Fama De Ruim (Ao Vivo)", artista: "Lauana Prado", spotifyUrl: "" },
  { titulo: "Retrovisor", artista: "Gusttavo Lima", spotifyUrl: "" },
  { titulo: "Saudade Proibida (Ao Vivo)", artista: "Simone Mendes", spotifyUrl: "" },
  { titulo: "Pele, Osso e Saudade (Ao Vivo)", artista: "Israel & Rodolffo", spotifyUrl: "" },
  { titulo: "Apaga Apaga Apaga", artista: "Danilo & Davi", spotifyUrl: "" }
];

// ============================================================
// 2. CONFIGURAÇÕES E ESTADO
// ============================================================

const STORAGE_KEY = 'sertanejo2025_deathmatch';

let estado = {
  rodada: 1,                // rodada atual
  confrontos: [],           // array de pares { a, b } (índices das músicas)
  indiceConfrontoAtual: 0,  // qual confronto da rodada está ativo
  vencedores: [],           // índices das músicas que avançaram
  ranking: {},              // { indiceMusica: numeroDeVitorias }
  finalizado: false         // se o torneio acabou
};

// ============================================================
// 3. FUNÇÕES UTILITÁRIAS
// ============================================================

/** Extrai o ID de uma faixa do Spotify a partir da URL */
function extrairTrackId(url) {
  if (!url) return null;
  // Formatos aceitos: /track/ID ou /embed/track/ID
  const match = url.match(/track\/([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
}

/** Retorna a URL de embed do Spotify para uma faixa */
function urlEmbedSpotify(url) {
  const id = extrairTrackId(url);
  return id ? `https://open.spotify.com/embed/track/${id}?utm_source=generator` : null;
}

/** Embaralha um array (Fisher-Yates) */
function embaralhar(array) {
  const copia = [...array];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// ============================================================
// 4. LÓGICA DO TORNEIO (DEATHMATCH)
// ============================================================

/** Cria os confrontos da primeira rodada (16 músicas → 8 confrontos) */
function criarConfrontosIniciais() {
  const indices = musicas.map((_, i) => i);
  const indicesEmbaralhados = embaralhar(indices);
  const confrontos = [];
  for (let i = 0; i < indicesEmbaralhados.length; i += 2) {
    confrontos.push({ a: indicesEmbaralhados[i], b: indicesEmbaralhados[i + 1] });
  }
  return confrontos;
}

/** Avança o torneio para a próxima rodada com os vencedores */
function avancarRodada() {
  const vencedores = estado.vencedores;
  if (vencedores.length <= 1) {
    estado.finalizado = true;
    salvarEstado();
    renderizar();
    return;
  }
  const novosConfrontos = [];
  for (let i = 0; i < vencedores.length; i += 2) {
    novosConfrontos.push({ a: vencedores[i], b: vencedores[i + 1] });
  }
  estado.confrontos = novosConfrontos;
  estado.vencedores = [];
  estado.indiceConfrontoAtual = 0;
  estado.rodada += 1;
  salvarEstado();
  renderizar();
}

/** Registra o voto do usuário no confronto atual */
function votar(indiceVencedor) {
  if (estado.finalizado) return;

  const confronto = estado.confrontos[estado.indiceConfrontoAtual];
  if (!confronto) return;

  // Atualiza ranking (vitórias)
  estado.ranking[indiceVencedor] = (estado.ranking[indiceVencedor] || 0) + 1;

  // Adiciona à lista de vencedores da rodada
  estado.vencedores.push(indiceVencedor);

  // Avança para o próximo confronto ou próxima rodada
  estado.indiceConfrontoAtual += 1;
  if (estado.indiceConfrontoAtual >= estado.confrontos.length) {
    avancarRodada();
  } else {
    salvarEstado();
    renderizar();
  }
}

// ============================================================
// 5. PERSISTÊNCIA (localStorage)
// ============================================================

function salvarEstado() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}

function carregarEstado() {
  const salvo = localStorage.getItem(STORAGE_KEY);
  if (salvo) {
    try {
      const parseado = JSON.parse(salvo);
      // Verificação básica para evitar estados corrompidos
      if (parseado.confrontos && Array.isArray(parseado.confrontos)) {
        estado = parseado;
        return true;
      }
    } catch (e) {
      console.warn('Estado salvo inválido, iniciando novo torneio.');
    }
  }
  return false;
}

// ============================================================
// 6. RENDERIZAÇÃO DA INTERFACE
// ============================================================

function renderizar() {
  const arena = document.getElementById('arena');
  const confrontoDiv = document.getElementById('confronto');
  const rodadaTitulo = document.getElementById('rodada-titulo');
  const rankingLista = document.getElementById('ranking-lista');

  // Se o torneio acabou, mostra o campeão
  if (estado.finalizado) {
    const campeaoIndex = estado.vencedores[0];
    const campeao = musicas[campeaoIndex];
    rodadaTitulo.textContent = '🏆 Torneio Finalizado!';
    confrontoDiv.innerHTML = `
      <div class="card-musica" style="border-color: gold; cursor: default;">
        <h3>${campeao.titulo}</h3>
        <p>${campeao.artista}</p>
        <p style="color: gold; font-weight: bold; margin-top: 10px;">CAMPEÃ!</p>
        ${renderizarPlayer(campeao)}
      </div>
    `;
    renderizarRanking(rankingLista);
    return;
  }

  // Renderiza o confronto atual
  const confronto = estado.confrontos[estado.indiceConfrontoAtual];
  if (!confronto) return;

  rodadaTitulo.textContent = `Rodada ${estado.rodada} — Confronto ${estado.indiceConfrontoAtual + 1} de ${estado.confrontos.length}`;

  const musicaA = musicas[confronto.a];
  const musicaB = musicas[confronto.b];

  confrontoDiv.innerHTML = `
    ${criarCard(musicaA, confronto.a)}
    ${criarCard(musicaB, confronto.b)}
  `;

  // Adiciona evento de clique aos cards
  document.querySelectorAll('.card-musica[data-index]').forEach(card => {
    card.addEventListener('click', () => {
      const index = parseInt(card.dataset.index, 10);
      votar(index);
    });
  });

  renderizarRanking(rankingLista);
}

/** Cria o HTML de um card de música */
function criarCard(musica, index) {
  const playerHtml = renderizarPlayer(musica);
  return `
    <div class="card-musica" data-index="${index}">
      <h3>${musica.titulo}</h3>
      <p>${musica.artista}</p>
      ${playerHtml}
    </div>
  `;
}

/** Renderiza o player embed ou um placeholder */
function renderizarPlayer(musica) {
  const embedUrl = urlEmbedSpotify(musica.spotifyUrl);
  if (embedUrl) {
    return `<iframe src="${embedUrl}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
  }
  return `<div class="player-placeholder">Cole o link do Spotify no script.js</div>`;
}

/** Renderiza o ranking ordenado por vitórias */
function renderizarRanking(listaEl) {
  const entradas = Object.entries(estado.ranking)
    .map(([index, vitorias]) => ({ index: parseInt(index), vitorias }))
    .sort((a, b) => b.vitorias - a.vitorias);

  if (entradas.length === 0) {
    listaEl.innerHTML = '<li style="color:#666;">Nenhum voto registrado ainda.</li>';
    return;
  }

  listaEl.innerHTML = entradas.map(({ index, vitorias }) => {
    const m = musicas[index];
    return `<li><span>${m.titulo} — ${m.artista}</span> <span>${vitorias} vitória(s)</span></li>`;
  }).join('');
}

// ============================================================
// 7. INICIALIZAÇÃO E REINÍCIO
// ============================================================

function iniciarTorneio() {
  estado = {
    rodada: 1,
    confrontos: criarConfrontosIniciais(),
    indiceConfrontoAtual: 0,
    vencedores: [],
    ranking: {},
    finalizado: false
  };
  salvarEstado();
  renderizar();
}

function reiniciarTorneio() {
  if (confirm('Tem certeza que deseja reiniciar o torneio? Todo o progresso será perdido.')) {
    localStorage.removeItem(STORAGE_KEY);
    iniciarTorneio();
  }
}

// Carrega estado salvo ou inicia novo
document.addEventListener('DOMContentLoaded', () => {
  const carregou = carregarEstado();
  if (!carregou) {
    iniciarTorneio();
  } else {
    renderizar();
  }

  document.getElementById('btn-reiniciar').addEventListener('click', reiniciarTorneio);
});
