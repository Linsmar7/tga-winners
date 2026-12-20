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
  X,
} from 'lucide-react';
import CountdownBadge from '../CountdownBadge';

export default function VotingBottomBar({
  edition,
  counts,
  user,
  existingVoter,
  isVotingOpen,
  isBeforeStart,
  isDirty,
  autoSaveEnabled,
  autoSaveStatus,
  onToggleAutoSave,
  saving,
  onSave,
  feedback,
  lockNotice,
  onDismissFeedback,
}) {
  const redirectBack = edition ? `/?year=${edition.year}` : '/';
  const isAllSaved = Boolean(existingVoter && !isDirty && !saving);

  return (
    <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-line-strong bg-stage/95 shadow-float backdrop-blur-md sm:bottom-0">
      <div className="h-[2px] w-full bg-obsidian">
        <div
          className={`h-full transition-all duration-300 ${
            counts.progressPct === 100 ? 'bg-live-500' : 'bg-gold-500'
          }`}
          style={{ width: `${counts.progressPct}%` }}
        />
      </div>

      <div className="mx-auto max-w-5xl px-4 py-2 sm:py-3 sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            aria-live={feedback.type === 'error' ? 'assertive' : 'polite'}
            className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              feedback.type === 'success'
                ? 'border-live-500/35 bg-live-500/15 text-live-300'
                : feedback.type === 'info'
                  ? 'border-gold-500/35 bg-gold-500/15 text-gold-300'
                  : 'border-crimson-500/40 bg-crimson-500/15 text-crimson-300'
            }`}
          >
            <span className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </span>
            <div className="flex items-center gap-1.5">
              {feedback.action && (
                <button
                  type="button"
                  onClick={feedback.action.onClick}
                  className="rounded-md border border-gold-500/45 bg-obsidian px-2.5 py-1 text-[11px] font-bold text-gold-300 transition hover:bg-panel"
                >
                  {feedback.action.label}
                </button>
              )}
              {onDismissFeedback && (
                <button
                  type="button"
                  onClick={onDismissFeedback}
                  aria-label="Dispensar mensagem"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md opacity-80 transition hover:bg-obsidian/40 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {isVotingOpen ? (
          user ? (
            <form
              onSubmit={onSave}
              className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-3"
            >
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="tabular-score font-mono text-ink-muted">
                  <strong className="text-gold-400">{counts.complete}</strong>/{counts.total}
                  <span className="hidden sm:inline">
                    {' '}
                    <span className="font-sans">completas</span> ({counts.progressPct}%)
                  </span>
                </span>

                <CountdownBadge edition={edition} compact />

                <span className="hidden items-center gap-1.5 text-ink-muted md:inline-flex">
                  <UserCheck className="h-3.5 w-3.5 text-live-400" />
                  <strong className="text-ink">{user.username}</strong>
                </span>

                {isDirty ? (
                  <span className="hidden rounded-md border border-gold-500/35 bg-gold-500/15 px-2 py-0.5 text-[11px] font-semibold text-gold-300 sm:inline">
                    {autoSaveStatus === 'saving' ? 'Salvando...' : 'Alterações não salvas'}
                  </span>
                ) : autoSaveStatus === 'saved' ? (
                  <span className="hidden items-center gap-1 text-[11px] font-semibold text-live-300 sm:inline-flex">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Salvo automaticamente</span>
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2.5 sm:justify-end sm:gap-3">
                <label className="flex min-h-[38px] cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <input
                    type="checkbox"
                    checked={autoSaveEnabled}
                    onChange={onToggleAutoSave}
                    className="h-4 w-4 rounded accent-gold-500"
                  />
                  <span>Salvar auto</span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className={`inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition disabled:opacity-60 sm:min-h-[42px] sm:gap-2 sm:px-5 sm:text-sm ${
                    isAllSaved
                      ? 'border border-live-500/40 bg-live-500/15 text-live-300 hover:bg-live-500/20'
                      : 'bg-gold-500 text-obsidian hover:bg-gold-400'
                  }`}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isAllSaved ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span className="sm:hidden">{isAllSaved ? 'Salvo' : 'Salvar'}</span>
                  <span className="hidden sm:inline">
                    {isAllSaved ? 'Tudo salvo' : 'Salvar Palpites'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span className="tabular-score">
                  <strong className="font-mono text-gold-400">{counts.complete}</strong>/
                  <span className="font-mono">{counts.total}</span> completas · Rascunho local
                </span>
                <CountdownBadge edition={edition} compact />
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/entrar?mode=register&redirect=${encodeURIComponent(redirectBack)}`}
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-line-strong bg-obsidian px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-gold-500/45 hover:text-gold-300"
                >
                  Criar conta
                </Link>
                <Link
                  to={`/entrar?redirect=${encodeURIComponent(redirectBack)}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-400"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Entrar para salvar</span>
                </Link>
              </div>
            </div>
          )
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-ink-dim" />
              <span>
                {lockNotice ||
                  (isBeforeStart
                    ? 'Votação ainda não iniciada.'
                    : 'Votação encerrada. Modo somente leitura.')}
              </span>
            </span>
            <Link
              to={`/ranking?year=${edition.year}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3.5 py-1.5 font-bold text-gold-300 transition hover:bg-gold-500/20"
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
