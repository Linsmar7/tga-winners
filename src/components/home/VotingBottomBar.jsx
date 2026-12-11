import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  LogIn,
  Save,
  UserCheck,
} from 'lucide-react';

export default function VotingBottomBar({
  edition,
  counts,
  user,
  isVotingOpen,
  isBeforeStart,
  isDirty,
  autoSaveEnabled,
  autoSaveStatus,
  onToggleAutoSave,
  saving,
  onSave,
  feedback,
}) {
  const redirectBack = edition ? `/?year=${edition.year}` : '/';

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line-strong bg-stage/95 shadow-float backdrop-blur-md">
      <div className="h-1 w-full bg-obsidian">
        <div
          className="h-full bg-gradient-to-r from-gold-600 via-gold-400 to-live-400 transition-all duration-300"
          style={{ width: `${counts.progressPct}%` }}
        />
      </div>

      <div className="mx-auto max-w-5xl px-4 py-3">
        {feedback && (
          <div
            role="status"
            className={`mb-2.5 flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              feedback.type === 'success'
                ? 'border-live-500/35 bg-live-500/15 text-live-300'
                : feedback.type === 'info'
                  ? 'border-gold-500/35 bg-gold-500/15 text-gold-300'
                  : 'border-crimson-500/40 bg-crimson-500/15 text-crimson-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <Check className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {isVotingOpen ? (
          user ? (
            <form
              onSubmit={onSave}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="tabular-score font-mono text-ink-muted">
                  <strong className="text-gold-400">{counts.complete}</strong>/{counts.total}{' '}
                  <span className="font-sans">completas</span> ({counts.progressPct}%)
                </span>

                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <UserCheck className="h-3.5 w-3.5 text-live-400" />
                  <strong className="text-ink">{user.username}</strong>
                </span>

                {isDirty ? (
                  <span className="rounded-md border border-gold-500/35 bg-gold-500/12 px-2 py-0.5 text-[11px] font-semibold text-gold-300">
                    {autoSaveStatus === 'saving' ? 'Salvando...' : 'Alterações não salvas'}
                  </span>
                ) : autoSaveStatus === 'saved' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-live-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Salvo automaticamente</span>
                  </span>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <input
                    type="checkbox"
                    checked={autoSaveEnabled}
                    onChange={onToggleAutoSave}
                    className="h-3.5 w-3.5 rounded accent-gold-500"
                  />
                  <span>Auto-save</span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-gold-500 px-5 py-2 text-sm font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>Salvar Palpites</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="tabular-score text-xs text-ink-muted">
                <strong className="font-mono text-gold-400">{counts.complete}</strong>/
                <span className="font-mono">{counts.total}</span> completas · Rascunho salvo
                localmente · Entre para enviar
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/entrar?mode=register&redirect=${encodeURIComponent(redirectBack)}`}
                  className="rounded-lg border border-line-strong bg-obsidian px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
                >
                  Criar conta
                </Link>
                <Link
                  to={`/entrar?redirect=${encodeURIComponent(redirectBack)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Entrar para salvar</span>
                </Link>
              </div>
            </div>
          )
        ) : (
          <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4 text-ink-dim" />
              <span>
                {isBeforeStart
                  ? 'Votação ainda não iniciada.'
                  : 'Votação encerrada. Modo somente leitura.'}
              </span>
            </span>
            <Link
              to={`/ranking?year=${edition.year}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/12 px-3.5 py-1.5 font-bold text-gold-300 transition hover:bg-gold-500/20"
            >
              <span>Ver Ranking</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
