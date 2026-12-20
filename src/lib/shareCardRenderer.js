function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  let cut = str;
  while (cut.length > 0 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else if (!current) {
      lines.push(truncateText(ctx, word, maxWidth));
      if (lines.length === maxLines) return lines;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        lines.push(truncateText(ctx, rest, maxWidth));
        return lines;
      }
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawCrownIcon(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const s = size / 24;
  ctx.beginPath();
  ctx.moveTo(2 * s, 18 * s);
  ctx.lineTo(4 * s, 7 * s);
  ctx.lineTo(9 * s, 12 * s);
  ctx.lineTo(12 * s, 5 * s);
  ctx.lineTo(15 * s, 12 * s);
  ctx.lineTo(20 * s, 7 * s);
  ctx.lineTo(22 * s, 18 * s);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillRect(2 * s, 19.5 * s, 20 * s, 2 * s);
  ctx.restore();
}

function drawTrophyIcon(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const s = size / 24;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, 2.2 * s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Cup body
  ctx.beginPath();
  ctx.moveTo(7 * s, 4 * s);
  ctx.lineTo(17 * s, 4 * s);
  ctx.lineTo(17 * s, 10 * s);
  ctx.arc(12 * s, 10 * s, 5 * s, 0, Math.PI, false);
  ctx.closePath();
  ctx.stroke();

  // Handles
  ctx.beginPath();
  ctx.moveTo(7 * s, 6 * s);
  ctx.lineTo(4.5 * s, 6 * s);
  ctx.arc(4.5 * s, 8.5 * s, 2.5 * s, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(7 * s, 11 * s);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(17 * s, 6 * s);
  ctx.lineTo(19.5 * s, 6 * s);
  ctx.arc(19.5 * s, 8.5 * s, 2.5 * s, -Math.PI / 2, Math.PI / 2, false);
  ctx.lineTo(17 * s, 11 * s);
  ctx.stroke();

  // Stem + base
  ctx.beginPath();
  ctx.moveTo(12 * s, 15 * s);
  ctx.lineTo(12 * s, 19.5 * s);
  ctx.moveTo(8 * s, 20 * s);
  ctx.lineTo(16 * s, 20 * s);
  ctx.stroke();

  ctx.restore();
}

function drawCoverImage(ctx, img, x, y, w, h, r) {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let drawX = x;
  let drawY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    drawX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    drawY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();

  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = '#334873';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawPill(ctx, text, x, y, { bg, border, color, font, h = 34, px = 14, align = 'left', maxWidth = 360 }) {
  ctx.save();
  ctx.font = font;
  const label = truncateText(ctx, text, maxWidth - px * 2);
  const tw = ctx.measureText(label).width;
  const w = Math.min(maxWidth, tw + px * 2);
  const drawX = align === 'right' ? x - w : x;

  roundRect(ctx, drawX, y, w, h, 8);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, drawX + px, y + h / 2 + 1);
  ctx.restore();
  return w;
}

/**
 * Carrega uma imagem de capa de forma segura para canvas (CORS anonymous).
 * Retorna null se falhar ou expirar, garantindo que o canvas nunca seja contaminado.
 */
export function loadCorsImage(url, timeoutMs = 3500) {
  if (!url || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => finish(null), timeoutMs);
    img.onload = () => finish(img.naturalWidth > 0 ? img : null);
    img.onerror = () => finish(null);
    img.src = url;
  });
}

function computeBallotInsights(picks) {
  const gameCounts = new Map();
  let sameCount = 0;
  let diffCount = 0;
  let bothCount = 0;
  let decidedCount = 0;
  let hitWillCount = 0;
  let bonusHitsCount = 0;
  let totalPoints = 0;

  for (const p of picks) {
    if (p.willWinName) {
      gameCounts.set(p.willWinName, (gameCounts.get(p.willWinName) || 0) + 1);
    }
    if (p.willWinName && p.wantWinName) {
      bothCount += 1;
      if (p.willWinName === p.wantWinName) sameCount += 1;
      else diffCount += 1;
    }
    if (p.isDecided) {
      decidedCount += 1;
      if (p.hitWill) hitWillCount += 1;
      if (p.hitBonus) bonusHitsCount += 1;
      totalPoints += Number(p.earnedPoints) || 0;
    }
  }

  let topGame = null;
  let topGameCount = 0;
  for (const [name, count] of gameCounts.entries()) {
    if (count > topGameCount) {
      topGame = name;
      topGameCount = count;
    }
  }

  const samePct = bothCount > 0 ? Math.round((sameCount / bothCount) * 100) : 0;
  const accuracyPct = decidedCount > 0 ? Math.round((hitWillCount / decidedCount) * 100) : 0;

  let profile = {
    tag: 'EQUILIBRADO',
    subtitle: `${diffCount} apostas em zebra`,
    accent: '#60A5FA',
  };

  if (bothCount >= 3) {
    if (samePct >= 75) {
      profile = {
        tag: 'SONHADOR',
        subtitle: `${samePct}% razão = coração`,
        accent: '#F5C44F',
      };
    } else if (diffCount / bothCount >= 0.6) {
      profile = {
        tag: 'ESTRATEGISTA',
        subtitle: `${diffCount} zebras na cartela`,
        accent: '#34D399',
      };
    }
  }

  return {
    topGame,
    topGameCount,
    sameCount,
    diffCount,
    bothCount,
    samePct,
    decidedCount,
    hitWillCount,
    bonusHitsCount,
    totalPoints,
    accuracyPct,
    profile,
  };
}

/**
 * Renderiza o card PNG compartilhável (modo 'picks' ou 'ranking') em um elemento <canvas>.
 */
export function renderShareCardToCanvas(
  canvas,
  {
    mode = 'picks',
    year,
    nickname,
    picks = [],
    totalCategories = 0,
    rankingEntry = null,
    totalParticipants = 0,
    heroImage = null,
  }
) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;

  // Solid Obsidian background (clean, zero muddy gradients)
  ctx.fillStyle = '#070B14';
  ctx.fillRect(0, 0, W, H);

  // Main Stage Broadcast Frame
  roundRect(ctx, 40, 40, W - 80, H - 80, 24);
  ctx.fillStyle = '#0D1424';
  ctx.fill();

  // Clipped solid Championship Gold top signal strip
  ctx.save();
  roundRect(ctx, 40, 40, W - 80, H - 80, 24);
  ctx.clip();
  ctx.fillStyle = '#F2B93B';
  ctx.fillRect(40, 40, W - 80, 8);
  ctx.restore();

  roundRect(ctx, 40, 40, W - 80, H - 80, 24);
  ctx.strokeStyle = '#22314F';
  ctx.lineWidth = 3;
  ctx.stroke();

  const insights = mode === 'picks' ? computeBallotInsights(picks) : null;

  // Header Brand + Nickname Lockup
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // Trophy badge box
  roundRect(ctx, 84, 96, 62, 62, 14);
  ctx.fillStyle = 'rgba(242, 185, 59, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 185, 59, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawTrophyIcon(ctx, 115, 127, 34, '#F5C44F');

  ctx.font = '800 60px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillStyle = '#F1F5F9';
  const titlePrefix = 'TGA WINNERS ';
  ctx.fillText(titlePrefix, 164, 144);
  const prefixW = ctx.measureText(titlePrefix).width;
  ctx.fillStyle = '#F2B93B';
  ctx.fillText(String(year || ''), 164 + prefixW, 144);

  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = '#8A9CB8';
  const headerSub =
    mode === 'ranking'
      ? 'RESULTADO NO RANKING'
      : insights && insights.decidedCount > 0
        ? 'CARTELA & DESEMPENHO'
        : 'CARTELA DE PALPITES';
  ctx.fillText(headerSub, 164, 178);

  // Right-aligned Player Chip + Archetype Tag
  const nickLabel = (nickname || 'MEUS PALPITES').toUpperCase();
  drawPill(ctx, nickLabel, W - 84, 96, {
    bg: '#131D33',
    border: '#F2B93B',
    color: '#F9D97E',
    font: '800 26px "Manrope", system-ui, sans-serif',
    h: 50,
    px: 20,
    align: 'right',
    maxWidth: 360,
  });

  if (mode === 'picks' && insights && picks.length > 0) {
    drawPill(ctx, `PERFIL · ${insights.profile.tag}`, W - 84, 156, {
      bg: '#0A101E',
      border: '#22314F',
      color: insights.profile.accent,
      font: '700 15px "JetBrains Mono", ui-monospace, monospace',
      h: 30,
      px: 12,
      align: 'right',
      maxWidth: 340,
    });
  } else if (mode === 'ranking' && rankingEntry) {
    drawPill(ctx, `${totalParticipants || 1} PARTICIPANTES`, W - 84, 156, {
      bg: '#0A101E',
      border: '#22314F',
      color: '#9AA8C2',
      font: '700 15px "JetBrains Mono", ui-monospace, monospace',
      h: 30,
      px: 12,
      align: 'right',
      maxWidth: 340,
    });
  }

  // Header divider
  ctx.strokeStyle = '#22314F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, 214);
  ctx.lineTo(W - 84, 214);
  ctx.stroke();

  if (mode === 'ranking' && rankingEntry) {
    renderRankingBody(ctx, W, rankingEntry, totalParticipants);
  } else {
    renderPicksBody(ctx, W, picks, totalCategories, insights, heroImage);
  }

  // Footer
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#8A9CB8';
  ctx.font = '600 19px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('TGA WINNERS · BOLÃO ENTRE AMIGOS', W / 2, H - 72);
}

function renderRankingBody(ctx, W, rankingEntry, totalParticipants) {
  // Big Podium Scoreboard Box
  roundRect(ctx, 84, 252, W - 168, 368, 20);
  ctx.fillStyle = '#131D33';
  ctx.fill();
  ctx.strokeStyle = '#F2B93B';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#9AA8C2';
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`CLASSIFICAÇÃO FINAL · ${totalParticipants || 1} JOGADORES`, W / 2, 314);

  ctx.fillStyle = '#F2B93B';
  ctx.font = '800 164px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillText(`#${rankingEntry.position}`, W / 2, 476);

  ctx.fillStyle = '#F1F5F9';
  ctx.font = '800 54px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillText(`${rankingEntry.total_points} PONTOS`, W / 2, 566);

  const statCards = [
    { label: 'VENCEDOR', val: String(rankingEntry.will_win_hits ?? 0), sub: 'acertos', color: '#F5C44F' },
    { label: 'BÔNUS ZEBRA', val: `+${rankingEntry.want_win_bonus_hits ?? 0}`, sub: 'torcida', color: '#FB7185' },
    { label: 'PRECISÃO', val: `${rankingEntry.accuracy_pct ?? 0}%`, sub: 'aproveitamento', color: '#34D399' },
  ];
  const gap = 20;
  const cardW = (W - 168 - gap * 2) / 3;
  statCards.forEach((sc, idx) => {
    const cx = 84 + idx * (cardW + gap);
    roundRect(ctx, cx, 654, cardW, 196, 18);
    ctx.fillStyle = '#0A101E';
    ctx.fill();
    ctx.strokeStyle = '#22314F';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9AA8C2';
    ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(sc.label, cx + cardW / 2, 702);

    ctx.fillStyle = sc.color;
    ctx.font = '800 72px "Barlow Condensed", system-ui, sans-serif';
    ctx.fillText(sc.val, cx + cardW / 2, 784);

    ctx.fillStyle = '#8A9CB8';
    ctx.font = '600 18px "Manrope", system-ui, sans-serif';
    ctx.fillText(sc.sub, cx + cardW / 2, 824);
  });

  const badges = rankingEntry.badges || [];
  if (badges.length > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9AA8C2';
    ctx.font = '700 19px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('CONQUISTAS DA EDIÇÃO', 84, 916);

    let bx = 84;
    let by = 944;
    ctx.font = '700 22px "Manrope", system-ui, sans-serif';
    for (const b of badges.slice(0, 8)) {
      const text = b.label.toUpperCase();
      const tw = ctx.measureText(text).width + 40;
      if (bx + tw > W - 84) {
        bx = 84;
        by += 62;
      }
      if (by > 1160) break;
      roundRect(ctx, bx, by, tw, 48, 12);
      ctx.fillStyle = '#131D33';
      ctx.fill();
      ctx.strokeStyle = 'rgba(242, 185, 59, 0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#F9D97E';
      ctx.fillText(text, bx + 20, by + 32);
      bx += tw + 14;
    }
  }
}

function renderPicksBody(ctx, W, picks, totalCategories, insights, heroImage) {
  if (!picks || picks.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8A9CB8';
    ctx.font = '600 30px "Manrope", system-ui, sans-serif';
    ctx.fillText('Nenhum palpite preenchido ainda.', W / 2, 660);
    return;
  }

  // 1. HERO SPOTLIGHT — GOTY (or top priority category)
  const heroIndex = picks.findIndex((p) => p.isGoty);
  const heroPick = heroIndex >= 0 ? picks[heroIndex] : picks[0];
  const otherPicks = picks.filter((_, idx) => idx !== (heroIndex >= 0 ? heroIndex : 0));

  const heroY = 240;
  const heroH = 256;
  const heroBorder = heroPick.isDecided
    ? heroPick.hitWill || heroPick.hitBonus
      ? '#10B981'
      : '#F43F5E'
    : '#F2B93B';

  roundRect(ctx, 84, heroY, W - 168, heroH, 20);
  ctx.fillStyle = '#131D33';
  ctx.fill();
  ctx.strokeStyle = heroBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Cover art box on the left
  const artX = 110;
  const artY = heroY + 26;
  const artW = 236;
  const artH = 204;

  if (heroImage) {
    drawCoverImage(ctx, heroImage, artX, artY, artW, artH, 14);
  } else {
    roundRect(ctx, artX, artY, artW, artH, 14);
    ctx.fillStyle = '#070B14';
    ctx.fill();
    ctx.strokeStyle = '#22314F';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCrownIcon(ctx, artX + artW / 2, artY + artH / 2 - 14, 62, '#F2B93B');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9AA8C2';
    ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(heroPick.isGoty ? 'GOTY PICK' : 'DESTAQUE', artX + artW / 2, artY + artH - 28);
  }

  // Hero text area on the right
  const contentX = 374;
  const contentW = W - 84 - 28 - contentX; // 594px

  // Top label pill + optional hit/miss pill
  drawPill(ctx, heroPick.categoryName.toUpperCase(), contentX, artY, {
    bg: '#F2B93B',
    color: '#070B14',
    font: '800 17px "JetBrains Mono", ui-monospace, monospace',
    h: 34,
    px: 14,
    align: 'left',
    maxWidth: heroPick.isDecided ? 340 : contentW,
  });

  if (heroPick.isDecided) {
    const didHit = heroPick.hitWill || heroPick.hitBonus;
    drawPill(
      ctx,
      didHit ? `ACERTOU · +${heroPick.earnedPoints} PTS` : 'ERROU',
      W - 112,
      artY,
      {
        bg: didHit ? '#10B981' : '#E11D48',
        color: didHit ? '#070B14' : '#FFFFFF',
        font: '800 16px "JetBrains Mono", ui-monospace, monospace',
        h: 34,
        px: 14,
        align: 'right',
        maxWidth: 230,
      }
    );
  }

  // Main GOTY Title (bold condensed, wrapped cleanly up to 2 lines)
  const heroTitle = heroPick.willWinName || heroPick.wantWinName || '—';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const titleFontSize = heroTitle.length > 26 ? 44 : 54;
  ctx.font = `800 ${titleFontSize}px "Barlow Condensed", system-ui, sans-serif`;
  const titleLines = wrapLines(ctx, heroTitle, contentW, 2);
  ctx.fillStyle = '#F1F5F9';
  const lineStep = titleFontSize + 6;
  const firstLineY = titleLines.length === 1 ? artY + 104 : artY + 86;
  titleLines.forEach((line, i) => {
    ctx.fillText(line, contentX, firstLineY + i * lineStep);
  });

  // Hero bottom context (Torcida or Official Winner)
  const bottomY = artY + artH - 36;
  if (heroPick.isDecided && !heroPick.hitWill && heroPick.winnerName) {
    drawPill(ctx, `VENCEDOR OFICIAL: ${heroPick.winnerName}`, contentX, bottomY, {
      bg: '#0A101E',
      border: 'rgba(242, 185, 59, 0.5)',
      color: '#F9D97E',
      font: '700 17px "Manrope", system-ui, sans-serif',
      h: 36,
      px: 14,
      align: 'left',
      maxWidth: contentW,
    });
  } else if (heroPick.wantWinName && heroPick.wantWinName !== heroPick.willWinName) {
    drawPill(ctx, `TORCIDA: ${heroPick.wantWinName}`, contentX, bottomY, {
      bg: 'rgba(225, 29, 72, 0.18)',
      border: 'rgba(244, 63, 94, 0.55)',
      color: '#FDA4AF',
      font: '700 18px "Manrope", system-ui, sans-serif',
      h: 36,
      px: 14,
      align: 'left',
      maxWidth: contentW,
    });
  } else if (heroPick.wantWinName && heroPick.willWinName) {
    drawPill(ctx, 'VENCEDOR + TORCIDA · CONFIANÇA TOTAL', contentX, bottomY, {
      bg: '#0A101E',
      border: '#22314F',
      color: '#F5C44F',
      font: '700 15px "JetBrains Mono", ui-monospace, monospace',
      h: 34,
      px: 14,
      align: 'left',
      maxWidth: contentW,
    });
  }

  // 2. HIGHLIGHTS & STATS STRIP (3 meaningful cards)
  const statsY = 520;
  const statsH = 148;
  const gap = 18;
  const tileW = (W - 168 - gap * 2) / 3; // 292px

  const topGameLabel = insights.topGame || '—';
  const topGameSub =
    insights.topGameCount > 1
      ? `${insights.topGameCount}× como Vencedor`
      : 'Apostas distribuídas';

  const tiles =
    insights.decidedCount > 0
      ? [
          {
            label: 'PONTOS NA CARTELA',
            value: `${insights.totalPoints} PTS`,
            sub:
              insights.bonusHitsCount > 0
                ? `${insights.hitWillCount} cravados · +${insights.bonusHitsCount} zebra`
                : `${insights.hitWillCount} vencedores cravados`,
            valueColor: '#F2B93B',
            isTextValue: false,
          },
          {
            label: 'APROVEITAMENTO',
            value: `${insights.accuracyPct}%`,
            sub: `${insights.hitWillCount} de ${insights.decidedCount} apuradas`,
            valueColor: insights.accuracyPct >= 50 ? '#34D399' : '#FB7185',
            isTextValue: false,
          },
          {
            label: 'APOSTA MÁXIMA',
            value: topGameLabel,
            sub: topGameSub,
            valueColor: '#F1F5F9',
            isTextValue: true,
          },
        ]
      : [
          {
            label: 'APOSTA MÁXIMA',
            value: topGameLabel,
            sub: topGameSub,
            valueColor: '#F5C44F',
            isTextValue: true,
          },
          {
            label: 'ESTILO DA CARTELA',
            value: insights.profile.tag,
            sub: insights.profile.subtitle,
            valueColor: insights.profile.accent,
            isTextValue: false,
          },
          {
            label: 'CARTELA',
            value: `${picks.length}/${totalCategories || picks.length}`,
            sub:
              insights.diffCount > 0
                ? `${insights.diffCount} zebras distintas`
                : 'Razão e coração alinhados',
            valueColor: '#34D399',
            isTextValue: false,
          },
        ];

  tiles.forEach((tile, idx) => {
    const tx = 84 + idx * (tileW + gap);
    roundRect(ctx, tx, statsY, tileW, statsH, 16);
    ctx.fillStyle = '#0A101E';
    ctx.fill();
    ctx.strokeStyle = '#22314F';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#8A9CB8';
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(tile.label, tx + 20, statsY + 34);

    if (tile.isTextValue) {
      ctx.fillStyle = tile.valueColor;
      ctx.font = '800 24px "Manrope", system-ui, sans-serif';
      const lines = wrapLines(ctx, tile.value, tileW - 40, 2);
      lines.forEach((l, li) => {
        ctx.fillText(l, tx + 20, statsY + 72 + li * 28);
      });
    } else {
      ctx.fillStyle = tile.valueColor;
      ctx.font = '800 48px "Barlow Condensed", system-ui, sans-serif';
      ctx.fillText(truncateText(ctx, tile.value, tileW - 40), tx + 20, statsY + 94);
    }

    ctx.fillStyle = '#9AA8C2';
    ctx.font = '600 16px "Manrope", system-ui, sans-serif';
    ctx.fillText(truncateText(ctx, tile.sub, tileW - 40), tx + 20, statsY + 128);
  });

  // 3. FEATURED CATEGORIES LIST (up to 5 clean, non-overlapping rows)
  const listHeaderY = 708;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#9AA8C2';
  ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('OUTROS DESTAQUES', 84, listHeaderY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#8A9CB8';
  ctx.fillText(
    `${picks.length} ${picks.length === 1 ? 'CATEGORIA PREENCHIDA' : 'CATEGORIAS PREENCHIDAS'}`,
    W - 84,
    listHeaderY
  );

  const shown = otherPicks.slice(0, 5);
  let rowY = 728;
  const rowH = 84;
  const rowGap = 12;

  shown.forEach((item) => {
    const isHit = item.isDecided && (item.hitWill || item.hitBonus);
    const isMiss = item.isDecided && !isHit;
    const hasDistinctWant = Boolean(item.wantWinName && item.wantWinName !== item.willWinName);

    roundRect(ctx, 84, rowY, W - 168, rowH, 14);
    ctx.fillStyle = isHit
      ? 'rgba(16, 185, 129, 0.1)'
      : isMiss
        ? 'rgba(244, 63, 94, 0.09)'
        : '#0A101E';
    ctx.fill();
    ctx.strokeStyle = isHit
      ? 'rgba(52, 211, 153, 0.65)'
      : isMiss
        ? 'rgba(244, 63, 94, 0.55)'
        : '#22314F';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Determine right pill first so left text maxWidth is strictly bounded (zero overlap possible)
    let rightReserved = 0;
    if (item.isDecided) {
      const pillText = item.hitWill
        ? `ACERTOU +${item.earnedPoints}`
        : item.hitBonus
          ? 'ZEBRA +1'
          : 'ERROU';
      const pillW = drawPill(ctx, pillText, W - 108, rowY + (rowH - 34) / 2, {
        bg: isHit ? '#10B981' : '#E11D48',
        color: isHit ? '#070B14' : '#FFFFFF',
        font: '800 15px "JetBrains Mono", ui-monospace, monospace',
        h: 34,
        px: 14,
        align: 'right',
        maxWidth: 210,
      });
      rightReserved = pillW + 24;
    } else if (hasDistinctWant) {
      const pillW = drawPill(ctx, `TORCIDA: ${item.wantWinName}`, W - 108, rowY + (rowH - 34) / 2, {
        bg: 'rgba(225, 29, 72, 0.16)',
        border: 'rgba(244, 63, 94, 0.5)',
        color: '#FDA4AF',
        font: '700 16px "Manrope", system-ui, sans-serif',
        h: 34,
        px: 12,
        align: 'right',
        maxWidth: 320,
      });
      rightReserved = pillW + 24;
    } else if (item.wantWinName && item.willWinName) {
      const pillW = drawPill(ctx, 'VENCEDOR + TORCIDA', W - 108, rowY + (rowH - 34) / 2, {
        bg: '#131D33',
        border: '#22314F',
        color: '#F5C44F',
        font: '700 14px "JetBrains Mono", ui-monospace, monospace',
        h: 32,
        px: 12,
        align: 'right',
        maxWidth: 220,
      });
      rightReserved = pillW + 24;
    }

    const leftMaxW = W - 168 - 52 - rightReserved;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#9AA8C2';
    ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(truncateText(ctx, item.categoryName.toUpperCase(), leftMaxW), 110, rowY + 30);

    ctx.fillStyle = isHit ? '#6EE7B7' : isMiss ? '#FDA4AF' : '#F1F5F9';
    ctx.font = '800 26px "Manrope", system-ui, sans-serif';
    ctx.fillText(
      truncateText(ctx, item.willWinName || item.wantWinName || '—', leftMaxW),
      110,
      rowY + 64
    );

    rowY += rowH + rowGap;
  });

  const remaining = otherPicks.length - shown.length;
  if (remaining > 0) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#9AA8C2';
    ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(
      `+ ${remaining} ${remaining === 1 ? 'OUTRA CATEGORIA' : 'OUTRAS CATEGORIAS'} NA CARTELA`,
      W / 2,
      rowY + 28
    );
  }
}
