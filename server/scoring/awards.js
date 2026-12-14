/**
 * Catálogo oficial de selos das premiações (usado para regras e tooltips explicativos).
 */
export const AWARD_BADGE_CATALOG = [
  {
    id: 'goty',
    label: 'Cravou o GOTY',
    icon: '👑',
    rule: 'Acertar o grande vencedor de Game of the Year no palpite "Vai Ganhar".',
  },
  {
    id: 'visionary',
    label: 'Único Visionário',
    icon: '🦄',
    rule: 'Ser a única pessoa do grupo a acertar o vencedor de alguma categoria (com 2+ votantes).',
  },
  {
    id: 'oracle',
    label: 'Oráculo',
    icon: '🔮',
    rule: 'Dono da maior sequência de acertos seguidos (ou melhor precisão) em "Vai Ganhar" na edição.',
  },
  {
    id: 'sniper',
    label: 'Sniper',
    icon: '🎯',
    rule: 'Manter 70% ou mais de precisão em "Vai Ganhar" (mínimo de 3 categorias apuradas).',
  },
  {
    id: 'hot_streak',
    label: 'Em Chamas',
    icon: '🔥',
    rule: 'Emendar 4 ou mais acertos consecutivos em "Vai Ganhar" durante a apuração.',
  },
  {
    id: 'clutch_upset',
    label: 'Profeta da Zebra',
    icon: '🧭',
    rule: 'Acertar a Zebra do Ano (a categoria mais difícil da edição, com até 40% de acertos).',
  },
  {
    id: 'zebra_hunter',
    label: 'Caçador de Zebras',
    icon: '⚡',
    rule: 'Acertar 2+ bônus de zebra (ou liderar a edição) quando a torcida "Quero" desbanca o favorito.',
  },
  {
    id: 'heavy_hitter',
    label: 'Peso Pesado',
    icon: '⭐',
    rule: 'Gabaritar todas as categorias de peso especial (que valem mais de 5 pts) já apuradas.',
  },
  {
    id: 'lucky_extra',
    label: 'Mestre dos Extras',
    icon: '🎲',
    rule: 'Acertar todos os palpites extras oficiais já apurados (ou liderar com 2+ acertos).',
  },
  {
    id: 'completionist',
    label: '100% Focado',
    icon: '✅',
    rule: 'Preencher "Vai Ganhar" e "Quero que Ganhe" em todas as categorias da edição.',
  },
  {
    id: 'contrarian',
    label: 'Do Contra',
    icon: '🔀',
    rule: 'Participante que mais votou contra o favorito da maioria em "Vai Ganhar".',
  },
  {
    id: 'mainstream',
    label: 'Voz da Maioria',
    icon: '👥',
    rule: 'Participante que mais acompanhou o consenso da galera em "Vai Ganhar".',
  },
  {
    id: 'dreamer',
    label: 'Sonhador',
    icon: '💭',
    rule: 'Quem mais alinhou razão e emoção, escolhendo o mesmo jogo em "Vai Ganhar" e "Quero".',
  },
  {
    id: 'pragmatic',
    label: 'Pragmático',
    icon: '🧠',
    rule: 'Quem mais separou razão e emoção, apostando diferente em "Vai Ganhar" e "Quero".',
  },
  {
    id: 'heart_breaker',
    label: 'Zica do Coração',
    icon: '👻',
    rule: 'Ter 0 acertos em "Quero que Ganhe" após 3 ou mais categorias apuradas.',
  },
  {
    id: 'iludido',
    label: 'Mais Iludido',
    icon: '🤡',
    rule: 'Recordista da edição em torcidas "Quero que Ganhe" que acabaram derrotadas.',
  },
];

const BADGE_RULE_BY_ID = new Map(AWARD_BADGE_CATALOG.map((b) => [b.id, b.rule]));

function makeBadge(id, label, icon, description) {
  return {
    id,
    label,
    icon,
    description,
    rule: BADGE_RULE_BY_ID.get(id) || description,
  };
}

/**
 * Calcula estatísticas coletivas da edição (Barbada, Zebra, Queridinho, Mais Iludido,
 * Oráculo, Sonhador, Pragmático, Gêmeos, Rivais, Único Visionário) e anexa selos
 * explicativos a cada participante do ranking das premiações.
 */
export function computeCommunityAwardsAndBadges({
  orderedCategories,
  categoryStatsMap,
  wantWinCountsByNominee,
  willWinCountsByNominee = new Map(),
  nomineesByCategoryId = new Map(),
  nomineesById,
  winnerByCategoryId,
  decidedSideBets = [],
  voters,
  votesByVoter,
  ranking,
}) {
  const votersById = new Map(voters.map((v) => [v.id, v]));
  const uniqueVisionaries = [];
  const visionaryDetailsByVoter = new Map();

  for (const stat of categoryStatsMap.values()) {
    if (stat.winner && stat.will_win_total >= 2 && stat.hit_voter_ids.length === 1) {
      const voterId = stat.hit_voter_ids[0];
      const voter = votersById.get(voterId);
      if (voter) {
        const detail = {
          voter_id: voterId,
          nickname: voter.nickname,
          category_id: stat.category_id,
          category_name: stat.category_name,
          winner_name: stat.winner.name,
          winner_image_url: stat.winner.image_url || null,
          total_votes: stat.will_win_total,
        };
        uniqueVisionaries.push(detail);
        if (!visionaryDetailsByVoter.has(voterId)) {
          visionaryDetailsByVoter.set(voterId, []);
        }
        visionaryDetailsByVoter.get(voterId).push(detail);
      }
    }
  }

  const decidedWithVotes = Array.from(categoryStatsMap.values()).filter(
    (s) => s.winner !== null && s.will_win_total > 0
  );

  let barbada = null;
  let zebra = null;
  let zebraStat = null;

  if (decidedWithVotes.length > 0) {
    const withPct = decidedWithVotes.map((s) => ({
      ...s,
      percentage: Math.round((s.will_win_hits / s.will_win_total) * 100),
      ratio: s.will_win_hits / s.will_win_total,
    }));

    const best = [...withPct].sort(
      (a, b) =>
        b.ratio - a.ratio ||
        b.will_win_hits - a.will_win_hits ||
        a.display_order - b.display_order
    )[0];

    barbada = {
      category_id: best.category_id,
      category_name: best.category_name,
      winner_name: best.winner.name,
      winner_image_url: best.winner.image_url || null,
      hits: best.will_win_hits,
      total_votes: best.will_win_total,
      percentage: best.percentage,
    };

    const hardest = [...withPct].sort(
      (a, b) =>
        a.ratio - b.ratio ||
        a.will_win_hits - b.will_win_hits ||
        a.display_order - b.display_order
    )[0];

    zebraStat = hardest;
    zebra = {
      category_id: hardest.category_id,
      category_name: hardest.category_name,
      winner_name: hardest.winner.name,
      winner_image_url: hardest.winner.image_url || null,
      hits: hardest.will_win_hits,
      total_votes: hardest.will_win_total,
      percentage: hardest.percentage,
    };
  }

  let queridinho = null;
  if (wantWinCountsByNominee.size > 0) {
    const categoriesById = new Map(orderedCategories.map((c) => [c.id, c]));
    let topNominee = null;
    let topCount = 0;

    for (const [nomineeId, count] of wantWinCountsByNominee.entries()) {
      if (count > topCount) {
        topCount = count;
        topNominee = nomineesById.get(nomineeId) || null;
      }
    }

    if (topNominee) {
      const cat = categoriesById.get(topNominee.category_id);
      queridinho = {
        nominee_id: topNominee.id,
        nominee_name: topNominee.name,
        image_url: topNominee.image_url || null,
        category_name: cat ? cat.name : '',
        votes_count: topCount,
      };
    }
  }

  const hasAnyWinner = winnerByCategoryId.size > 0;

  let maisIludido = null;
  if (hasAnyWinner && ranking.length > 0) {
    const topDeluded = [...ranking]
      .filter((r) => r.deluded_count > 0)
      .sort(
        (a, b) =>
          b.deluded_count - a.deluded_count || a.nickname.localeCompare(b.nickname, 'pt-BR')
      )[0];

    if (topDeluded) {
      maisIludido = {
        voter_id: topDeluded.voter_id,
        nickname: topDeluded.nickname,
        lost_want_win_count: topDeluded.deluded_count,
      };
    }
  }

  let oracle = null;
  if (hasAnyWinner && ranking.length > 0) {
    const topOracle = [...ranking]
      .filter((r) => r.will_win_hits > 0)
      .sort(
        (a, b) =>
          b.best_streak - a.best_streak ||
          b.accuracy_pct - a.accuracy_pct ||
          b.will_win_hits - a.will_win_hits ||
          a.nickname.localeCompare(b.nickname, 'pt-BR')
      )[0];

    if (topOracle) {
      oracle = {
        voter_id: topOracle.voter_id,
        nickname: topOracle.nickname,
        best_streak: topOracle.best_streak,
        accuracy_pct: topOracle.accuracy_pct,
        will_win_hits: topOracle.will_win_hits,
      };
    }
  }

  const topDreamer = [...ranking]
    .filter((r) => r.dreamer_count > 0)
    .sort(
      (a, b) => b.dreamer_count - a.dreamer_count || a.nickname.localeCompare(b.nickname, 'pt-BR')
    )[0];
  const dreamer = topDreamer
    ? {
        voter_id: topDreamer.voter_id,
        nickname: topDreamer.nickname,
        count: topDreamer.dreamer_count,
      }
    : null;

  const topPragmatic = [...ranking]
    .filter((r) => r.pragmatic_count > 0)
    .sort(
      (a, b) =>
        b.pragmatic_count - a.pragmatic_count || a.nickname.localeCompare(b.nickname, 'pt-BR')
    )[0];
  const pragmatic = topPragmatic
    ? {
        voter_id: topPragmatic.voter_id,
        nickname: topPragmatic.nickname,
        count: topPragmatic.pragmatic_count,
      }
    : null;

  // Consenso por categoria (favorito único da maioria em Vai Ganhar) para Do Contra / Voz da Maioria
  const consensusLeaderByCategory = new Map();
  if (voters.length >= 2) {
    for (const cat of orderedCategories) {
      const catNoms = nomineesByCategoryId.get(cat.id) || [];
      let topId = null;
      let topCnt = 0;
      let tieCount = 0;
      for (const n of catNoms) {
        const c = willWinCountsByNominee.get(n.id) || 0;
        if (c > topCnt) {
          topCnt = c;
          topId = n.id;
          tieCount = 1;
        } else if (c > 0 && c === topCnt) {
          tieCount += 1;
        }
      }
      if (topId != null && topCnt >= 2 && tieCount === 1) {
        consensusLeaderByCategory.set(cat.id, topId);
      }
    }
  }

  const contrarianByVoter = new Map();
  const mainstreamByVoter = new Map();
  if (consensusLeaderByCategory.size >= 2) {
    for (const voter of voters) {
      const vMap = votesByVoter.get(voter.id);
      if (!vMap) continue;
      let against = 0;
      let withMajority = 0;
      for (const [catId, favId] of consensusLeaderByCategory.entries()) {
        const picked = vMap.get(catId)?.will_win_nominee_id;
        if (picked == null) continue;
        if (picked === favId) withMajority += 1;
        else against += 1;
      }
      contrarianByVoter.set(voter.id, against);
      mainstreamByVoter.set(voter.id, withMajority);
    }
  }

  const topContrarian = [...ranking]
    .map((r) => ({ voter_id: r.voter_id, nickname: r.nickname, count: contrarianByVoter.get(r.voter_id) || 0 }))
    .filter((r) => r.count >= 2)
    .sort((a, b) => b.count - a.count || a.nickname.localeCompare(b.nickname, 'pt-BR'))[0] || null;

  const topMainstream = [...ranking]
    .map((r) => ({ voter_id: r.voter_id, nickname: r.nickname, count: mainstreamByVoter.get(r.voter_id) || 0 }))
    .filter((r) => r.count >= 2)
    .sort((a, b) => b.count - a.count || a.nickname.localeCompare(b.nickname, 'pt-BR'))[0] || null;

  // Líder de bônus zebra e extras oficiais
  const topZebraHunter = hasAnyWinner
    ? [...ranking]
        .filter((r) => r.want_win_bonus_hits > 0)
        .sort(
          (a, b) =>
            b.want_win_bonus_hits - a.want_win_bonus_hits ||
            a.nickname.localeCompare(b.nickname, 'pt-BR')
        )[0] || null
    : null;

  const topSideBetWinner =
    decidedSideBets.length > 0
      ? [...ranking]
          .filter((r) => (r.side_bet_hits || 0) >= 2)
          .sort(
            (a, b) =>
              (b.side_bet_hits || 0) - (a.side_bet_hits || 0) ||
              a.nickname.localeCompare(b.nickname, 'pt-BR')
          )[0] || null
      : null;

  const zebraHitVoterIds =
    zebraStat && zebraStat.percentage <= 40 && zebraStat.will_win_hits >= 1
      ? new Set(zebraStat.hit_voter_ids)
      : new Set();

  const { twins, rivals } = computePairSimilarity({ voters, votesByVoter, orderedCategories });

  for (const entry of ranking) {
    const badges = [];

    if (entry.hit_goty) {
      badges.push(
        makeBadge(
          'goty',
          'Cravou o GOTY',
          '👑',
          'Acertou o grande vencedor de Game of the Year no palpite "Vai Ganhar".'
        )
      );
    }

    const visList = visionaryDetailsByVoter.get(entry.voter_id);
    if (visList && visList.length > 0) {
      const sample = visList[0];
      const extraCount = visList.length > 1 ? ` (+${visList.length - 1} outra${visList.length > 2 ? 's' : ''})` : '';
      badges.push(
        makeBadge(
          'visionary',
          'Único Visionário',
          '🦄',
          `Foi a única pessoa do grupo a acertar ${sample.winner_name} em ${sample.category_name}${extraCount}.`
        )
      );
    }

    if (oracle && oracle.voter_id === entry.voter_id) {
      badges.push(
        makeBadge(
          'oracle',
          'Oráculo',
          '🔮',
          `Melhor sequência da edição em "Vai Ganhar": ${entry.best_streak} acerto${entry.best_streak === 1 ? '' : 's'} seguido${entry.best_streak === 1 ? '' : 's'} e ${entry.accuracy_pct}% de precisão.`
        )
      );
    }

    if ((entry.decided_voted_count || 0) >= 3 && entry.accuracy_pct >= 70) {
      badges.push(
        makeBadge(
          'sniper',
          'Sniper',
          '🎯',
          `Precisão cirúrgica: acertou ${entry.accuracy_pct}% das categorias apuradas (${entry.will_win_hits}/${entry.decided_voted_count}) em "Vai Ganhar".`
        )
      );
    }

    if (entry.best_streak >= 4) {
      badges.push(
        makeBadge(
          'hot_streak',
          'Em Chamas',
          '🔥',
          `Emendou ${entry.best_streak} acertos consecutivos em "Vai Ganhar" durante a apuração.`
        )
      );
    }

    if (zebraHitVoterIds.has(entry.voter_id) && zebraStat) {
      badges.push(
        makeBadge(
          'clutch_upset',
          'Profeta da Zebra',
          '🧭',
          `Cravou a Zebra do Ano: ${zebraStat.winner.name} em ${zebraStat.category_name} (só ${zebraStat.percentage}% do grupo acertou).`
        )
      );
    }

    if (
      entry.want_win_bonus_hits >= 2 ||
      (topZebraHunter && topZebraHunter.voter_id === entry.voter_id && entry.want_win_bonus_hits >= 1)
    ) {
      badges.push(
        makeBadge(
          'zebra_hunter',
          'Caçador de Zebras',
          '⚡',
          `Acertou ${entry.want_win_bonus_hits} bônus de zebra — quando a escolha do coração ("Quero") venceu contra o favorito.`
        )
      );
    }

    if ((entry.heavy_decided_count || 0) >= 1 && entry.heavy_hits_count === entry.heavy_decided_count) {
      badges.push(
        makeBadge(
          'heavy_hitter',
          'Peso Pesado',
          '⭐',
          `Gabaritou todas as ${entry.heavy_decided_count} categorias de peso especial (>5 pts) já apuradas.`
        )
      );
    }

    if (
      decidedSideBets.length >= 1 &&
      ((entry.side_bet_hits || 0) === decidedSideBets.length ||
        (topSideBetWinner && topSideBetWinner.voter_id === entry.voter_id))
    ) {
      badges.push(
        makeBadge(
          'lucky_extra',
          'Mestre dos Extras',
          '🎲',
          `Acertou ${entry.side_bet_hits} de ${decidedSideBets.length} palpites extras oficiais já apurados.`
        )
      );
    }

    if (orderedCategories.length >= 3 && (entry.complete_categories || 0) === orderedCategories.length) {
      badges.push(
        makeBadge(
          'completionist',
          '100% Focado',
          '✅',
          `Completou 100% da cartela de premiações, votando em "Vai Ganhar" e "Quero" nas ${orderedCategories.length} categorias.`
        )
      );
    }

    if (topContrarian && topContrarian.voter_id === entry.voter_id) {
      badges.push(
        makeBadge(
          'contrarian',
          'Do Contra',
          '🔀',
          `Mais rebelde do bolão: votou contra o favorito da maioria em ${topContrarian.count} categorias.`
        )
      );
    }

    if (topMainstream && topMainstream.voter_id === entry.voter_id) {
      badges.push(
        makeBadge(
          'mainstream',
          'Voz da Maioria',
          '👥',
          `Sintonia total com a galera: escolheu o favorito da maioria em ${topMainstream.count} categorias.`
        )
      );
    }

    if (dreamer && dreamer.voter_id === entry.voter_id && entry.dreamer_count >= 2) {
      badges.push(
        makeBadge(
          'dreamer',
          'Sonhador',
          '💭',
          `Quem mais alinhou razão e emoção: colocou o mesmo jogo em "Vai Ganhar" e "Quero" ${entry.dreamer_count} vezes.`
        )
      );
    }

    if (pragmatic && pragmatic.voter_id === entry.voter_id && entry.pragmatic_count >= 2) {
      badges.push(
        makeBadge(
          'pragmatic',
          'Pragmático',
          '🧠',
          `Quem mais separou razão e emoção: votou diferente em "Vai Ganhar" e "Quero" ${entry.pragmatic_count} vezes.`
        )
      );
    }

    if ((entry.decided_want_voted_count || 0) >= 3 && (entry.want_win_total_hits || 0) === 0) {
      badges.push(
        makeBadge(
          'heart_breaker',
          'Zica do Coração',
          '👻',
          `Nenhuma torcida "Quero" venceu até agora: 0 acertos em ${entry.decided_want_voted_count} categorias apuradas.`
        )
      );
    }

    if (maisIludido && maisIludido.voter_id === entry.voter_id) {
      badges.push(
        makeBadge(
          'iludido',
          'Mais Iludido',
          '🤡',
          `Recordista da edição em torcidas derrotadas no "Quero que Ganhe" (${entry.deluded_count} derrotas).`
        )
      );
    }

    entry.badges = badges;
  }

  return {
    barbada,
    zebra,
    queridinho,
    mais_iludido: maisIludido,
    oracle,
    unique_visionaries: uniqueVisionaries,
    dreamer,
    pragmatic,
    contrarian: topContrarian,
    mainstream: topMainstream,
    twins,
    rivals,
    badge_catalog: AWARD_BADGE_CATALOG,
  };
}

function computePairSimilarity({ voters, votesByVoter, orderedCategories }) {
  if (voters.length < 2) return { twins: null, rivals: null };

  let bestPair = null;
  let worstPair = null;

  for (let i = 0; i < voters.length; i++) {
    const vA = voters[i];
    const mapA = votesByVoter.get(vA.id);
    if (!mapA) continue;

    for (let j = i + 1; j < voters.length; j++) {
      const vB = voters[j];
      const mapB = votesByVoter.get(vB.id);
      if (!mapB) continue;

      let shared = 0;
      let same = 0;
      for (const cat of orderedCategories) {
        const aWill = mapA.get(cat.id)?.will_win_nominee_id;
        const bWill = mapB.get(cat.id)?.will_win_nominee_id;
        if (aWill != null && bWill != null) {
          shared += 1;
          if (aWill === bWill) same += 1;
        }
      }
      if (shared === 0) continue;

      const ratio = same / shared;
      const pair = {
        voter_a_id: vA.id,
        voter_a_nickname: vA.nickname,
        voter_b_id: vB.id,
        voter_b_nickname: vB.nickname,
        same_count: same,
        shared_count: shared,
        percentage: Math.round(ratio * 100),
        ratio,
      };

      if (
        !bestPair ||
        pair.ratio > bestPair.ratio ||
        (pair.ratio === bestPair.ratio && pair.shared_count > bestPair.shared_count)
      ) {
        bestPair = pair;
      }
      if (
        !worstPair ||
        pair.ratio < worstPair.ratio ||
        (pair.ratio === worstPair.ratio && pair.shared_count > worstPair.shared_count)
      ) {
        worstPair = pair;
      }
    }
  }

  const stripRatio = (p) => {
    if (!p) return null;
    const { ratio: _r, ...clean } = p;
    return clean;
  };

  return {
    twins: stripRatio(bestPair),
    rivals: stripRatio(worstPair),
  };
}
