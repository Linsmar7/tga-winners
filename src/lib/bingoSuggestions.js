/**
 * Banco de sugestões divertidas de clichês do TGA para preencher a cartela 5x5
 * e ideias rápidas para a lista de até 20 previsões.
 */

export const BINGO_COLUMNS = ['B', 'I', 'N', 'G', 'O'];

export const BINGO_SUGGESTIONS = [
  'Geoff fala "World Premiere"',
  'Hideo Kojima aparece no palco',
  'Música corta o discurso de alguém',
  'Shadow drop ("disponível hoje!")',
  'Trailer 100% CGI sem gameplay',
  'Celebridade de Hollywood apresenta prêmio',
  'Orquestra arrasa no medley do GOTY',
  'Remake ou remaster clássico anunciado',
  'Piada com a duração dos discursos',
  'Erro técnico ou microfone falhando',
  'Anúncio de DLC ou expansão surpresa',
  'Trailer de novo jogo soulslike',
  'Prêmio entregue em 5s no bloco rápido',
  'Muppet ou personagem fantasiado no palco',
  'Anúncio de série ou filme baseado em jogo',
  'Data vaga ("Coming 2027" ou "TBA")',
  'Colaboração inesperada / crossover',
  'Jogo mobile ou gacha no meio do show',
  'Indicado indie vence categoria grande',
  'Aplauso de pé da plateia',
  'Gameplay jogado ao vivo no palco',
  'Trailer com música pop desacelerada',
  'Alguém agradece a família emocionado',
  'Apresentador erra pronúncia de um nome',
  'Referência ou meme de Half-Life 3',
  'Novo jogo da FromSoftware / Miyazaki',
  'Trailer da Capcom (RE / Monster Hunter)',
  'Novo RPG gigante da Atlus ou Square Enix',
  'Anúncio de console, portátil ou hardware',
  'Estúdio indie formado por veteranos',
  'Alguém sobe com jaqueta/visual icônico',
  'Show musical ao vivo de banda/cantor',
  'Jogo anunciado que já tinha vazado antes',
  'Trailer de terror espacial ou sci-fi',
  'Anúncio "One More Thing" no encerramento',
  'Fã grita algo da plateia durante pausa',
  'Desenvolvedor lê discurso no celular',
  'Referência a algum meme do TGA passado',
  'Trailer exclusivo de jogo de luta',
  'Novo projeto de estúdio brasileiro/latino',
];

export const PREDICTION_SUGGESTIONS = [
  'Novo trailer de GTA VI com data confirmada',
  'Anúncio do próximo jogo da FromSoftware',
  'Remake de um clássico de PS1/PS2 revelado',
  'Shadow drop de um indie muito aguardado durante a live',
  'Half-Life 3 ou novo jogo da Valve anunciado no encerramento',
  'Novo trailer de gameplay de The Witcher 4',
  'Capcom anuncia novo Resident Evil ou Dino Crisis',
  'Hideo Kojima revela trailer inédito de OD ou Physint',
  'Novo jogo 3D de Mario ou Zelda aparece em teaser',
  'DLC surpresa anunciada para o vencedor do GOTY',
  'Anúncio de nova adaptação de game para série/filme',
  'Square Enix mostra novidades de Kingdom Hearts 4 ou FF7 Parte 3',
  'Persona 6 finalmente revelado com janela de lançamento',
  'Jogo indie leva mais de 3 estatuetas na noite',
  'Novo projeto da Santa Monica Studio ou Naughty Dog revelado',
];

export const CLIENT_BINGO_LINES = [
  { id: 'row-0', type: 'row', label: 'Linha 1', cells: [0, 1, 2, 3, 4] },
  { id: 'row-1', type: 'row', label: 'Linha 2', cells: [5, 6, 7, 8, 9] },
  { id: 'row-2', type: 'row', label: 'Linha 3', cells: [10, 11, 12, 13, 14] },
  { id: 'row-3', type: 'row', label: 'Linha 4', cells: [15, 16, 17, 18, 19] },
  { id: 'row-4', type: 'row', label: 'Linha 5', cells: [20, 21, 22, 23, 24] },
  { id: 'col-0', type: 'col', label: 'Coluna B', cells: [0, 5, 10, 15, 20] },
  { id: 'col-1', type: 'col', label: 'Coluna I', cells: [1, 6, 11, 16, 21] },
  { id: 'col-2', type: 'col', label: 'Coluna N', cells: [2, 7, 12, 17, 22] },
  { id: 'col-3', type: 'col', label: 'Coluna G', cells: [3, 8, 13, 18, 23] },
  { id: 'col-4', type: 'col', label: 'Coluna O', cells: [4, 9, 14, 19, 24] },
  { id: 'diag-main', type: 'diag', label: 'Diagonal Principal', cells: [0, 6, 12, 18, 24] },
  { id: 'diag-anti', type: 'diag', label: 'Diagonal Secundária', cells: [4, 8, 12, 16, 20] },
];

export const CLIENT_MILESTONES = [
  { hits: 5, bonus: 5, label: '5+ previsões' },
  { hits: 10, bonus: 10, label: '10+ previsões' },
  { hits: 15, bonus: 15, label: '15+ previsões' },
  { hits: 20, bonus: 25, label: 'Gabarito 20/20' },
];

export function cellCoordLabel(position) {
  const row = Math.floor(position / 5) + 1;
  const col = BINGO_COLUMNS[position % 5] || 'B';
  return `${col}${row}`;
}

export function computeClientBingoScore({ centerIsFree = false, cells = [], predictions = [] }) {
  const effectiveMarked = new Array(25).fill(false);
  let filledCellsCount = 0;
  let markedCellsCount = 0;

  for (let i = 0; i < 25; i += 1) {
    const cell = cells[i];
    const isFree = Boolean(centerIsFree) && i === 12;
    if (isFree) {
      effectiveMarked[i] = true;
      continue;
    }
    const text = typeof cell?.text === 'string' ? cell.text.trim() : '';
    if (text) {
      filledCellsCount += 1;
      if (cell?.is_marked) {
        markedCellsCount += 1;
        effectiveMarked[i] = true;
      }
    }
  }

  const completedLines = CLIENT_BINGO_LINES.filter((line) =>
    line.cells.every((idx) => effectiveMarked[idx])
  );
  const requiredNonFree = centerIsFree ? 24 : 25;
  const isBlackout = markedCellsCount === requiredNonFree && effectiveMarked.every(Boolean);

  const cellPoints = markedCellsCount * 2;
  const linePoints = completedLines.length * 10;
  const blackoutBonus = isBlackout ? 25 : 0;
  const bingoPoints = cellPoints + linePoints + blackoutBonus;

  const validPreds = (predictions || [])
    .filter((p) => typeof p?.text === 'string' && p.text.trim().length > 0)
    .slice(0, 20);
  const predictionsHits = validPreds.filter((p) => Boolean(p.is_hit)).length;
  const predictionsBasePoints = predictionsHits * 5;
  const unlockedMilestones = CLIENT_MILESTONES.filter((m) => predictionsHits >= m.hits);
  const predictionsMilestoneBonus = unlockedMilestones.reduce((acc, m) => acc + m.bonus, 0);
  const predictionsPoints = predictionsBasePoints + predictionsMilestoneBonus;

  return {
    filled_cells_count: filledCellsCount,
    total_editable_cells: requiredNonFree,
    marked_cells_count: markedCellsCount,
    cell_points: cellPoints,
    completed_lines: completedLines,
    completed_lines_count: completedLines.length,
    line_points: linePoints,
    is_blackout: isBlackout,
    blackout_bonus: blackoutBonus,
    bingo_points: bingoPoints,
    predictions_count: validPreds.length,
    predictions_hits: predictionsHits,
    predictions_base_points: predictionsBasePoints,
    unlocked_milestones: unlockedMilestones,
    predictions_milestone_bonus: predictionsMilestoneBonus,
    predictions_points: predictionsPoints,
    total_points: bingoPoints + predictionsPoints,
  };
}

export function formatBingoForClipboard({ year, username, card, predictions, score }) {
  const lines = [];
  const personalPts = Number(score.personal_tga_points) || 0;
  const totalPts = score.bingo_points + score.predictions_points + personalPts;
  lines.push(`🎲 BINGO & PREVISÕES TGA ${year} — ${username || 'Participante'}`);
  const breakdownParts = [
    `${score.bingo_points} Bingo`,
    `${score.predictions_points} Previsões`,
  ];
  if (personalPts > 0 || (score.personal_tga_picks_count || 0) > 0) {
    breakdownParts.push(`${personalPts} Meu TGA`);
  }
  lines.push(`Placar Bingo+Previsões: ${totalPts} pts (${breakdownParts.join(' + ')})`);
  lines.push('');
  lines.push(
    `🟩 BINGO 5×5 (${score.marked_cells_count}/${score.total_editable_cells} casas · ${score.completed_lines_count} linha${score.completed_lines_count === 1 ? '' : 's'})`
  );
  if (card?.cells?.length === 25) {
    for (let r = 0; r < 5; r += 1) {
      const rowCells = card.cells.slice(r * 5, r * 5 + 5);
      const icons = rowCells
        .map((c, idx) => {
          const isFree = card.center_is_free && r * 5 + idx === 12;
          if (isFree) return '⭐';
          if (!c.text?.trim()) return '▫️';
          return c.is_marked ? '🟩' : '⬛';
        })
        .join('');
      lines.push(icons);
    }
  }
  const validPreds = (predictions || []).filter((p) => p.text?.trim());
  if (validPreds.length > 0) {
    lines.push('');
    lines.push(`🔮 MINHAS PREVISÕES (${score.predictions_hits}/${validPreds.length})`);
    validPreds.forEach((p, idx) => {
      lines.push(`${p.is_hit ? '✅' : '⬜'} ${idx + 1}. ${p.text.trim()}`);
    });
  }
  return lines.join('\n');
}

export { formatPersonalTgaForClipboard } from './personalTga';
