import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, Share2 } from 'lucide-react';
import Modal from './ui/Modal';
import { loadCorsImage, renderShareCardToCanvas } from '../lib/shareCardRenderer';

export default function ShareCardModal({
  open,
  onClose,
  mode = 'picks',
  year,
  nickname,
  picks = [],
  totalCategories = 0,
  rankingEntry = null,
  totalParticipants = 0,
}) {
  const canvasRef = useRef(null);
  const statusTimerRef = useRef(null);
  const [statusMsg, setStatusMsg] = useState(null); // null | { kind: 'copied' | 'downloaded', text }

  useEffect(() => {
    return () => clearTimeout(statusTimerRef.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const heroPick = picks.find((p) => p.isGoty) || picks[0] || null;
    const heroImgUrl =
      mode === 'picks' ? heroPick?.willWinImageUrl || heroPick?.wantWinImageUrl || null : null;

    const drawWithImage = (heroImage) => {
      if (!cancelled && canvasRef.current) {
        renderShareCardToCanvas(canvasRef.current, {
          mode,
          year,
          nickname,
          picks,
          totalCategories,
          rankingEntry,
          totalParticipants,
          heroImage,
        });
      }
    };

    const run = async () => {
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        await document.fonts.ready.catch(() => {});
      }
      // Draw immediately with clean vector fallback, then upgrade with cover art if CORS allows
      drawWithImage(null);
      if (heroImgUrl) {
        const img = await loadCorsImage(heroImgUrl);
        if (img && !cancelled) {
          drawWithImage(img);
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [open, mode, year, nickname, picks, totalCategories, rankingEntry, totalParticipants]);

  const showTempStatus = (kind, text) => {
    clearTimeout(statusTimerRef.current);
    setStatusMsg({ kind, text });
    statusTimerRef.current = setTimeout(() => setStatusMsg(null), 3000);
  };

  const handleDownload = (isFallback = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `tga-${year || 'winners'}-${mode}-${(nickname || 'card').toLowerCase().replace(/\s+/g, '-')}.png`;
    a.click();
    if (isFallback) {
      showTempStatus(
        'downloaded',
        'Seu navegador não suporta copiar imagem — o PNG foi baixado automaticamente.'
      );
    }
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob && navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
        showTempStatus('copied', 'Imagem copiada para a área de transferência!');
        return;
      }
      handleDownload(true);
    } catch {
      handleDownload(true);
    }
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      const file = new File([blob], `tga-${year || ''}-${mode}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `TGA Winners ${year || ''}`,
          text: `Meus resultados no bolão do TGA ${year || ''}!`,
          files: [file],
        });
        return;
      }
      handleDownload(true);
    } catch {
      // usuário cancelou share
    }
  };

  const canvasDescription =
    mode === 'ranking' && rankingEntry
      ? `Card PNG de resultado TGA ${year || ''} para ${nickname || 'participante'}: #${rankingEntry.position} com ${rankingEntry.total_points} pontos`
      : `Card PNG dos palpites TGA ${year || ''} de ${nickname || 'participante'}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={ImageIcon}
      title={`Card Compartilhável (${mode === 'ranking' ? 'Resultado' : 'Palpites'})`}
      subtitle={
        mode === 'picks' && picks.length > 0
          ? `GOTY em destaque, estatísticas da cartela e top categorias (${picks.length} palpites)`
          : undefined
      }
      maxWidth="max-w-lg"
      bodyClassName="bg-obsidian/80 p-4"
      footer={
        <>
          <button
            type="button"
            onClick={handleCopyImage}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line-strong bg-obsidian px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
          >
            {statusMsg?.kind === 'copied' ? (
              <Check className="h-3.5 w-3.5 text-live-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{statusMsg?.kind === 'copied' ? 'Imagem copiada!' : 'Copiar imagem'}</span>
          </button>

          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line-strong bg-obsidian px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Compartilhar</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleDownload(false)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Baixar PNG</span>
          </button>
        </>
      }
    >
      {statusMsg && (
        <div
          role="status"
          aria-live="polite"
          className="mb-3 rounded-lg border border-live-500/35 bg-live-500/15 px-3 py-2 text-center text-xs font-semibold text-live-300"
        >
          {statusMsg.text}
        </div>
      )}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={canvasDescription}
        className="mx-auto w-full max-w-[360px] rounded-xl border border-line-strong shadow-float"
      />
    </Modal>
  );
}
