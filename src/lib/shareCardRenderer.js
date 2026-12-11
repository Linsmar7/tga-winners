function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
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

/**
 * Renderiza o card PNG compartilhável (modo 'picks' ou 'ranking') em um elemento <canvas>.
 */
export function renderShareCardToCanvas(
  canvas,
  { mode = 'picks', year, nickname, picks = [], rankingEntry = null, totalParticipants = 0 }
) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;

  // Obsidian-navy broadcast canvas
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#070B14');
  bgGrad.addColorStop(0.55, '#0D1424');
  bgGrad.addColorStop(1, '#070B14');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 160, 30, W / 2, 160, 560);
  glow.addColorStop(0, 'rgba(242, 185, 59, 0.2)');
  glow.addColorStop(0.5, 'rgba(59, 130, 246, 0.08)');
  glow.addColorStop(1, 'rgba(7, 11, 20, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outer broadcast frame
  roundRect(ctx, 42, 42, W - 84, H - 84, 24);
  ctx.strokeStyle = 'rgba(34, 49, 79, 0.95)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Top broadcast signal strip
  const topBarGrad = ctx.createLinearGradient(42, 42, W - 42, 42);
  topBarGrad.addColorStop(0, '#D69A1E');
  topBarGrad.addColorStop(0.55, '#F5C44F');
  topBarGrad.addColorStop(1, '#34D399');
  ctx.fillStyle = topBarGrad;
  ctx.fillRect(42, 42, W - 84, 8);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5C44F';
  ctx.font = '700 26px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('THE GAME AWARDS · BOLÃO ENTRE AMIGOS', W / 2, 128);

  ctx.fillStyle = '#F1F5F9';
  ctx.font = '800 84px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillText(`TGA WINNERS ${year || ''}`, W / 2, 214);

  const nickLabel = nickname ? nickname.toUpperCase() : 'MEUS PALPITES';
  ctx.font = '700 30px "Manrope", system-ui, sans-serif';
  const nickW = Math.min(720, ctx.measureText(nickLabel).width + 80);
  roundRect(ctx, (W - nickW) / 2, 244, nickW, 60, 14);
  ctx.fillStyle = 'rgba(242, 185, 59, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 185, 59, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#F9D97E';
  ctx.fillText(truncateText(ctx, nickLabel, nickW - 44), W / 2, 284);

  if (mode === 'ranking' && rankingEntry) {
    renderRankingBody(ctx, W, rankingEntry, totalParticipants);
  } else {
    renderPicksBody(ctx, W, picks);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7D8FAD';
  ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('TGA WINNERS · PLACAR AO VIVO', W / 2, H - 76);
}

function renderRankingBody(ctx, W, rankingEntry, totalParticipants) {
  roundRect(ctx, 96, 356, W - 192, 344, 20);
  ctx.fillStyle = '#0D1424';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 185, 59, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#9AA8C2';
  ctx.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`CLASSIFICAÇÃO (${totalParticipants || 1} PARTICIPANTES)`, W / 2, 420);

  ctx.fillStyle = '#F2B93B';
  ctx.font = '800 146px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillText(`#${rankingEntry.position}`, W / 2, 568);

  ctx.fillStyle = '#F1F5F9';
  ctx.font = '800 52px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillText(`${rankingEntry.total_points} PONTOS`, W / 2, 650);

  const statCards = [
    { label: 'VAI GANHAR', val: String(rankingEntry.will_win_hits ?? 0), color: '#F5C44F' },
    { label: 'BÔNUS ZEBRA', val: `+${rankingEntry.want_win_bonus_hits ?? 0}`, color: '#FB7185' },
    { label: 'PRECISÃO', val: `${rankingEntry.accuracy_pct ?? 0}%`, color: '#34D399' },
  ];
  const cardW = (W - 192 - 48) / 3;
  statCards.forEach((sc, idx) => {
    const cx = 96 + idx * (cardW + 24);
    roundRect(ctx, cx, 738, cardW, 180, 18);
    ctx.fillStyle = '#131D33';
    ctx.fill();
    ctx.strokeStyle = '#22314F';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = sc.color;
    ctx.font = '800 68px "Barlow Condensed", system-ui, sans-serif';
    ctx.fillText(sc.val, cx + cardW / 2, 836);

    ctx.fillStyle = '#9AA8C2';
    ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(sc.label, cx + cardW / 2, 888);
  });

  const badges = rankingEntry.badges || [];
  if (badges.length > 0) {
    ctx.fillStyle = '#9AA8C2';
    ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('CONQUISTAS DA EDIÇÃO', W / 2, 992);

    let bx = 96;
    let by = 1028;
    ctx.font = '700 24px "Manrope", system-ui, sans-serif';
    ctx.textAlign = 'left';
    for (const b of badges.slice(0, 6)) {
      const text = b.label.toUpperCase();
      const tw = ctx.measureText(text).width + 44;
      if (bx + tw > W - 96) {
        bx = 96;
        by += 66;
      }
      roundRect(ctx, bx, by, tw, 50, 12);
      ctx.fillStyle = 'rgba(242, 185, 59, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(242, 185, 59, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#F9D97E';
      ctx.fillText(text, bx + 22, by + 33);
      bx += tw + 14;
    }
    ctx.textAlign = 'center';
  }
}

function renderPicksBody(ctx, W, picks) {
  const shown = picks.slice(0, 7);
  let y = 352;

  if (shown.length === 0) {
    ctx.fillStyle = '#7D8FAD';
    ctx.font = '600 30px "Manrope", system-ui, sans-serif';
    ctx.fillText('Nenhum palpite preenchido ainda.', W / 2, 660);
    return;
  }

  ctx.textAlign = 'left';
  shown.forEach((item) => {
    roundRect(ctx, 84, y, W - 168, 114, 16);
    ctx.fillStyle = '#0D1424';
    ctx.fill();
    ctx.strokeStyle = '#22314F';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#9AA8C2';
    ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(truncateText(ctx, item.categoryName.toUpperCase(), W - 220), 114, y + 38);

    ctx.fillStyle = '#F5C44F';
    ctx.font = '700 26px "Manrope", system-ui, sans-serif';
    ctx.fillText(`VAI: ${truncateText(ctx, item.willWinName || '—', 390)}`, 114, y + 84);

    ctx.fillStyle = '#FB7185';
    ctx.font = '700 24px "Manrope", system-ui, sans-serif';
    ctx.fillText(`QUERO: ${truncateText(ctx, item.wantWinName || '—', 350)}`, 565, y + 84);

    y += 128;
  });

  if (picks.length > shown.length) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9AA8C2';
    ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`+ ${picks.length - shown.length} OUTRAS CATEGORIAS PREENCHIDAS`, W / 2, y + 24);
  }
}
