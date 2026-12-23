// Painel · rua fora de uso: um sombreado em cima da rua e da sombra dela, só para avisar. As gaiolas, a placa e as contas continuam iguais.
//   Quem liga e desliga é a chave no fim do painel da rua. Fica guardado neste computador até alguém desligar; "Começar novo dia" não mexe nisso.
// No mapa 4D quem sombreia é o galpão (o mapa4d.js diz a ele quais são). Aqui fica a planta.
'use strict';
const FORA_DE_USO = 'vol-ruas-fora-de-uso';
let foraDeUso = new Set(lerLocal(FORA_DE_USO, []));                    // 'B7': a rua 7 do Lado B
const ruaParada = (sd, r) => foraDeUso.has(sd + r);
function trocarUso(sd, r) { const k = sd + r; if (!foraDeUso.delete(k)) foraDeUso.add(k); gravarLocal(FORA_DE_USO, [...foraDeUso]); render(); }
addEventListener('storage', e => { if (e.key === FORA_DE_USO) { foraDeUso = new Set(lerLocal(FORA_DE_USO, [])); render(); } });      // o painel aberto em outra aba do mesmo computador
const chaveDeUso = (sd, r) => `<button type="button" class="uso" role="switch" aria-checked="${ruaParada(sd, r)}" data-uso>Rua fora de uso<i></i></button>`;

const uso = $('#uso');
/** Na planta: cada rua fora de uso escurece aos poucos, e clareia do mesmo jeito quando volta. */
function sombrearRuas() {
  uso.classList.toggle('leve', st.v === 'rua' || st.v === 'falta');     // com a rua aberta, ou procurando o que falta, dá para ver o que tem nela
  const clara = k => st.v === 'home' || (st.v === 'falta' ? !st.side || st.side === k[0] : st.side === k[0] && (st.v === 'side' || (st.v === 'rua' && st.r === +k[1])));      // onde a névoa já escurece, não escurece duas vezes
  for (const e of [...uso.children]) if (!foraDeUso.has(e.dataset.k) && !e.classList.contains('sai')) { e.classList.add('sai'); setTimeout(() => e.remove(), 400); }
  for (const k of foraDeUso) {
    const l = uso.querySelectorAll(`[data-k="${k}"]:not(.sai)`); if (l.length) { for (const e of l) e.hidden = !clara(k); continue; } const g = G[k[0]][k[1] - 1];
    uso.insertAdjacentHTML('beforeend', [union([g.head, g.block]), ...(g.sslots.length ? [g.sarea] : [])].map(b => `<i data-k="${k}"${clara(k) ? '' : ' hidden'} style="${rect(pad(b, .002))}"></i>`).join(''));
  }
}
