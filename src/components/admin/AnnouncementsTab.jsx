import React, { useMemo, useState } from 'react';
import {
  Download,
  FileJson,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import NomineeImage from '../NomineeImage';
import SearchInput from '../ui/SearchInput';
import Modal from '../ui/Modal';
import ConfirmModal from '../ui/ConfirmModal';
import { AnnouncementTypeBadge } from '../announcements/AnnouncementCard';

const EMPTY_FORM = {
  title: '',
  announcement_type: 'world_premiere',
  developer: '',
  platforms: '',
  release_window: '',
  description: '',
  image_url: '',
  trailer_url: '',
  source_url: '',
  is_highlight: false,
};

export default function AnnouncementsTab({
  currentEdition,
  announcements = [],
  hasPreset = false,
  selectedEditionId,
  onReload,
  notify,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [importOpen, setImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importing, setImporting] = useState(false);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return announcements;
    return announcements.filter((item) =>
      [item.title, item.developer, item.platforms, item.release_window]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [announcements, searchQuery]);

  if (!currentEdition) {
    return (
      <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
        Nenhuma edição selecionada.
      </div>
    );
  }

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      announcement_type: item.announcement_type || 'world_premiere',
      developer: item.developer || '',
      platforms: item.platforms || '',
      release_window: item.release_window || '',
      description: item.description || '',
      image_url: item.image_url || '',
      trailer_url: item.trailer_url || '',
      source_url: item.source_url || '',
      is_highlight: Boolean(item.is_highlight),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
      };
      if (editingId) {
        await apiFetch(`/api/admin/announcements/${editingId}`, {
          method: 'PUT',
          body: payload,
        });
        notify('Anúncio atualizado!');
      } else {
        await apiFetch(`/api/admin/editions/${selectedEditionId}/announcements`, {
          method: 'POST',
          body: payload,
        });
        notify('Jogo anunciado adicionado!');
      }
      resetForm();
      await onReload(selectedEditionId);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLookupImage = async () => {
    if (!form.title.trim()) {
      notify('Digite o título do jogo antes de buscar a capa.', 'error');
      return;
    }
    setLookingUp(true);
    try {
      const res = await apiFetch('/api/admin/nominees/lookup', {
        method: 'POST',
        body: { name: form.title.trim(), kind: 'game' },
      });
      if (!res.image_url && !res.external_url) {
        notify('Nenhuma capa encontrada automaticamente.', 'error');
      } else {
        setForm((prev) => ({
          ...prev,
          image_url: res.image_url || prev.image_url,
          source_url: prev.source_url || res.external_url || '',
        }));
        notify('Capa/link preenchidos automaticamente!');
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLookingUp(false);
    }
  };

  const handleUploadImage = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiFetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      setForm((prev) => ({ ...prev, image_url: res.url }));
      notify('Imagem enviada!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleToggleHighlight = async (item) => {
    try {
      await apiFetch(`/api/admin/announcements/${item.id}`, {
        method: 'PUT',
        body: { is_highlight: !item.is_highlight },
      });
      await onReload(selectedEditionId);
      notify(
        !item.is_highlight ? `"${item.title}" marcado como destaque.` : `"${item.title}" removido dos destaques.`
      );
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = (item) => {
    setConfirmDeleteItem(item);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteItem || deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/announcements/${confirmDeleteItem.id}`, { method: 'DELETE' });
      if (editingId === confirmDeleteItem.id) resetForm();
      await onReload(selectedEditionId);
      notify('Anúncio removido.');
      setConfirmDeleteItem(null);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleSeedPreset = async () => {
    setSeeding(true);
    try {
      const res = await apiFetch(`/api/admin/editions/${selectedEditionId}/announcements/seed-preset`, {
        method: 'POST',
      });
      await onReload(selectedEditionId);
      notify(
        `Catálogo TGA ${currentEdition.year}: ${res.created} adicionados, ${res.updated} atualizados, ${res.skipped} já existentes.`
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSeeding(false);
    }
  };

  const getImportPreview = () => {
    if (!importJsonText.trim()) return null;
    try {
      const parsed = JSON.parse(importJsonText);
      const list = Array.isArray(parsed?.announcements)
        ? parsed.announcements
        : Array.isArray(parsed)
          ? parsed
          : null;
      if (!list) return { error: 'Formato inválido: falta o array "announcements".' };
      return { count: list.length, payload: parsed };
    } catch {
      return { error: 'JSON inválido. Verifique a sintaxe.' };
    }
  };

  const handleImportSubmit = async () => {
    const preview = getImportPreview();
    if (!preview || preview.error) {
      notify(preview?.error || 'Informe um JSON válido.', 'error');
      return;
    }
    setImporting(true);
    try {
      const res = await apiFetch(
        `/api/admin/editions/${selectedEditionId}/announcements/import-json`,
        {
          method: 'POST',
          body: preview.payload,
        }
      );
      setImportJsonText('');
      setImportOpen(false);
      await onReload(selectedEditionId);
      notify(
        `${res.created} adicionados · ${res.updated} atualizados · ${res.skipped} ignorados`
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  const importPreview = getImportPreview();

  return (
    <div className="space-y-5">
      {/* Create / Edit Form */}
      <form onSubmit={handleSubmit} className="surface-stage space-y-3.5 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-gold-400" />
            <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
              {editingId ? 'Editar Anúncio' : `Novo Jogo Anunciado — TGA ${currentEdition.year}`}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasPreset && (
              <button
                type="button"
                onClick={handleSeedPreset}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3 py-1.5 text-xs font-bold text-gold-300 transition hover:bg-gold-500 hover:text-obsidian disabled:opacity-50"
              >
                {seeding ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>Carregar catálogo TGA {currentEdition.year}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
            >
              <FileJson className="h-3.5 w-3.5 text-gold-400" />
              <span>Importar JSON</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label
              htmlFor="ann-title"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Título do jogo *
            </label>
            <input
              id="ann-title"
              type="text"
              required
              placeholder="Ex: The Witcher IV"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs text-ink placeholder-ink-dim focus:border-gold-500"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="ann-type"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Tipo
            </label>
            <select
              id="ann-type"
              value={form.announcement_type}
              onChange={(e) => setForm((p) => ({ ...p, announcement_type: e.target.value }))}
              className="w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs font-semibold text-ink focus:border-gold-500"
            >
              <option value="world_premiere">Estreia Mundial</option>
              <option value="trailer">Novo Trailer</option>
              <option value="update">DLC / Update</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="ann-release"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Lançamento
            </label>
            <input
              id="ann-release"
              type="text"
              placeholder="Ex: 2028 ou 27 abr. 2027"
              value={form.release_window}
              onChange={(e) => setForm((p) => ({ ...p, release_window: e.target.value }))}
              className="w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs text-ink placeholder-ink-dim focus:border-gold-500"
            />
          </div>

          <div className="sm:col-span-6">
            <label
              htmlFor="ann-developer"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Estúdio / Publisher
            </label>
            <input
              id="ann-developer"
              type="text"
              placeholder="Ex: CD Projekt Red"
              value={form.developer}
              onChange={(e) => setForm((p) => ({ ...p, developer: e.target.value }))}
              className="w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs text-ink placeholder-ink-dim focus:border-gold-500"
            />
          </div>

          <div className="sm:col-span-6">
            <label
              htmlFor="ann-platforms"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Plataformas
            </label>
            <input
              id="ann-platforms"
              type="text"
              placeholder="Ex: PS5, Xbox Series X|S, Switch 2, PC"
              value={form.platforms}
              onChange={(e) => setForm((p) => ({ ...p, platforms: e.target.value }))}
              className="w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs text-ink placeholder-ink-dim focus:border-gold-500"
            />
          </div>

          <div className="sm:col-span-12">
            <label
              htmlFor="ann-description"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Resumo do anúncio
            </label>
            <textarea
              id="ann-description"
              rows={2}
              placeholder="Resumo curto do que foi revelado na cerimônia..."
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs text-ink placeholder-ink-dim focus:border-gold-500"
            />
          </div>

          <div className="sm:col-span-6">
            <label
              htmlFor="ann-image-url"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              URL da capa
            </label>
            <div className="flex gap-1.5">
              <input
                id="ann-image-url"
                type="text"
                placeholder="https://... ou /uploads/..."
                value={form.image_url}
                onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                className="min-w-0 flex-1 rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs text-ink placeholder-ink-dim focus:border-gold-500"
              />
              <button
                type="button"
                onClick={handleLookupImage}
                disabled={lookingUp}
                aria-label="Buscar capa automaticamente na Steam/Wikipedia"
                title="Buscar capa automaticamente na Steam/Wikipedia"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-obsidian px-2.5 py-2 text-xs font-semibold text-gold-300 transition hover:border-gold-500/45 disabled:opacity-50"
              >
                {lookingUp ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">Capa</span>
              </button>
              <label
                title="Enviar imagem local"
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-line-control bg-obsidian px-2.5 py-2 text-xs font-semibold text-ink-muted transition focus-within:ring-2 focus-within:ring-gold-500/70 hover:border-gold-500/60 hover:text-ink"
              >
                <span className="sr-only">Enviar imagem local</span>
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleUploadImage(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="ann-trailer-url"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Link do Trailer (opcional)
            </label>
            <input
              id="ann-trailer-url"
              type="url"
              placeholder="https://youtube.com/..."
              value={form.trailer_url}
              onChange={(e) => setForm((p) => ({ ...p, trailer_url: e.target.value }))}
              className="w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs text-ink placeholder-ink-dim focus:border-gold-500"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="ann-source-url"
              className="mb-1 block text-xs font-semibold text-ink-muted"
            >
              Steam / Site (opcional)
            </label>
            <input
              id="ann-source-url"
              type="url"
              placeholder="https://store.steampowered.com/..."
              value={form.source_url}
              onChange={(e) => setForm((p) => ({ ...p, source_url: e.target.value }))}
              className="w-full rounded-lg border border-line-control bg-obsidian px-3 py-2 text-xs text-ink placeholder-ink-dim focus:border-gold-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-muted">
            <input
              type="checkbox"
              checked={form.is_highlight}
              onChange={(e) => setForm((p) => ({ ...p, is_highlight: e.target.checked }))}
              className="h-4 w-4 rounded accent-gold-500"
            />
            <Sparkles className="h-3.5 w-3.5 text-gold-400" />
            <span>Destacar na seção &ldquo;Destaques da Noite&rdquo;</span>
          </label>

          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink-muted transition hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancelar edição</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              <span>{editingId ? 'Salvar alterações' : 'Adicionar jogo'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Registered Announcements List */}
      <section className="surface-stage overflow-hidden rounded-xl">
        <div className="flex flex-col gap-3 border-b border-line bg-panel/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
            Jogos Cadastrados{' '}
            <span className="tabular-score font-mono text-sm text-gold-400">
              ({announcements.length})
            </span>
          </h2>
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Filtrar jogos cadastrados..."
            className="sm:max-w-xs"
          />
        </div>

        {announcements.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-muted">
            Nenhum jogo anunciado cadastrado para o TGA {currentEdition.year} ainda.
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-ink-muted">
            Nenhum resultado para &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="divide-y divide-line/80">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <NomineeImage
                    src={item.image_url}
                    alt={item.title}
                    className="h-[42px] w-[84px]"
                    iconClassName="h-4 w-4"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-ink">{item.title}</span>
                      <AnnouncementTypeBadge type={item.announcement_type} compact />
                      {item.release_window && (
                        <span className="tabular-score rounded border border-line bg-obsidian px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                          {item.release_window}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-ink-dim">
                      {[item.developer, item.platforms].filter(Boolean).join(' · ') ||
                        item.description ||
                        'Sem detalhes'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleHighlight(item)}
                    title={item.is_highlight ? 'Remover dos destaques' : 'Marcar como destaque'}
                    aria-label={item.is_highlight ? 'Remover dos destaques' : 'Marcar como destaque'}
                    className={`rounded-lg border p-1.5 transition ${
                      item.is_highlight
                        ? 'border-gold-500/45 bg-gold-500/15 text-gold-400'
                        : 'border-line bg-obsidian text-ink-dim hover:border-gold-500/40 hover:text-gold-300'
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${item.is_highlight ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    title="Editar anúncio"
                    aria-label={`Editar ${item.title}`}
                    className="rounded-lg border border-line bg-obsidian p-1.5 text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    title="Remover anúncio"
                    aria-label={`Remover ${item.title}`}
                    className="rounded-lg border border-line bg-obsidian p-1.5 text-ink-muted transition hover:border-crimson-500/45 hover:text-crimson-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        icon={FileJson}
        title={`Importar Anúncios — TGA ${currentEdition.year}`}
        subtitle='Envie ou cole um JSON com o array "announcements". Jogos já cadastrados são atualizados sem duplicar.'
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="rounded-lg border border-line-strong px-4 py-2 text-xs font-semibold text-ink-muted transition hover:bg-elevated hover:text-ink"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleImportSubmit}
              disabled={importing || !importJsonText.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-50"
            >
              {importing ? (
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
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) setImportJsonText(await file.text());
                }}
              />
            </label>

            {importPreview &&
              (importPreview.error ? (
                <span className="text-xs font-semibold text-crimson-300">
                  {importPreview.error}
                </span>
              ) : (
                <span className="tabular-score rounded-md border border-live-500/35 bg-live-500/15 px-3 py-1 font-mono text-xs font-bold text-live-300">
                  {importPreview.count} jogos detectados
                </span>
              ))}
          </div>

          <textarea
            rows={10}
            aria-label="JSON de anúncios para importar"
            placeholder='{"announcements": [{"title": "The Witcher IV", "announcement_type": "trailer", "developer": "CD Projekt Red", "release_window": "2028"}]}'
            value={importJsonText}
            onChange={(e) => setImportJsonText(e.target.value)}
            className="w-full rounded-lg border border-line-control bg-obsidian p-3 font-mono text-xs text-ink placeholder-ink-dim focus:border-gold-500"
          />
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteItem)}
        onClose={() => setConfirmDeleteItem(null)}
        onConfirm={handleConfirmDelete}
        title="Remover anúncio?"
        description={
          confirmDeleteItem
            ? `Remover "${confirmDeleteItem.title}" dos anúncios do TGA ${currentEdition.year}?`
            : ''
        }
        confirmLabel="Remover anúncio"
        loading={deleting}
      />
    </div>
  );
}
