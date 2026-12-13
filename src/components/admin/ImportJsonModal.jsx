import React, { useState } from 'react';
import { FileJson, Loader2, Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import Modal from '../ui/Modal';

export default function ImportJsonModal({
  open,
  onClose,
  currentEdition,
  selectedEditionId,
  onReload,
  notify,
}) {
  const [importJsonText, setImportJsonText] = useState('');
  const [importingJson, setImportingJson] = useState(false);

  if (!open || !currentEdition) return null;

  const handleImportJsonFile = async (file) => {
    if (!file) return;
    const text = await file.text();
    setImportJsonText(text);
  };

  const getImportPreview = () => {
    if (!importJsonText.trim()) return null;
    try {
      const parsed = JSON.parse(importJsonText);
      const cats = Array.isArray(parsed?.categories)
        ? parsed.categories
        : Array.isArray(parsed)
          ? parsed
          : null;
      if (!cats) return { error: 'Formato inválido: falta o array "categories".' };
      const nomineesTotal = cats.reduce(
        (sum, c) => sum + (Array.isArray(c?.nominees) ? c.nominees.length : 0),
        0
      );
      return { categoriesCount: cats.length, nomineesCount: nomineesTotal, payload: parsed };
    } catch {
      return { error: 'JSON inválido. Verifique a sintaxe.' };
    }
  };

  const handleSubmit = async () => {
    if (!selectedEditionId) return;
    const preview = getImportPreview();
    if (!preview || preview.error) {
      notify(preview?.error || 'Cole ou envie um arquivo JSON válido.', 'error');
      return;
    }

    setImportingJson(true);
    try {
      const res = await apiFetch(`/api/admin/editions/${selectedEditionId}/import-json`, {
        method: 'POST',
        body: preview.payload,
      });
      setImportJsonText('');
      onClose();
      await onReload(selectedEditionId);
      notify(
        `${res.categories_created} cat. criadas (${res.categories_reused} existentes) · ${res.nominees_created} indicados adicionados`
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setImportingJson(false);
    }
  };

  const preview = getImportPreview();

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={FileJson}
      title={`Importar Categorias e Indicados — TGA ${currentEdition.year}`}
      subtitle="Categorias já existentes são reaproveitadas (apenas novos indicados são adicionados)."
      maxWidth="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line-strong px-4 py-2 text-xs font-semibold text-ink-muted transition hover:bg-elevated hover:text-ink"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={importingJson || !importJsonText.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-50"
          >
            {importingJson ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileJson className="h-4 w-4" />
            )}
            <span>Importar agora</span>
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line-control bg-obsidian px-3.5 py-2 text-xs font-semibold text-ink transition focus-within:ring-2 focus-within:ring-gold-500/70 hover:border-gold-500/60 hover:text-gold-300">
            <Upload className="h-3.5 w-3.5 text-gold-400" />
            <span>Selecionar arquivo .json</span>
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => handleImportJsonFile(e.target.files?.[0])}
            />
          </label>

          {preview &&
            (preview.error ? (
              <span className="text-xs font-semibold text-crimson-300">{preview.error}</span>
            ) : (
              <span className="tabular-score rounded-md border border-live-500/35 bg-live-500/15 px-3 py-1 font-mono text-xs font-bold text-live-300">
                {preview.categoriesCount} categorias · {preview.nomineesCount} indicados
              </span>
            ))}
        </div>

        <textarea
          rows={12}
          aria-label="JSON de categorias e indicados para importar"
          placeholder='{"categories": [{"name": "Game of the Year", "points_weight": 10, "nominees": [{"name": "Nome do Jogo"}]}]}'
          value={importJsonText}
          onChange={(e) => setImportJsonText(e.target.value)}
          className="w-full rounded-lg border border-line-control bg-obsidian p-3 font-mono text-xs text-ink placeholder-ink-dim focus:border-gold-500"
        />
      </div>
    </Modal>
  );
}
