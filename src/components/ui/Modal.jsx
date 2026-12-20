import React, { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useModalBehavior } from '../../lib/useModalBehavior';

/**
 * Shell padronizado para modais (aria-labelledby, focus trap, restauração de foco,
 * fecha com Esc e clique intencional no backdrop, trava scroll do body).
 */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon,
  headerActions,
  footer,
  maxWidth = 'max-w-2xl',
  bodyClassName = 'p-4 sm:p-5',
  children,
}) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const backdropMouseDownRef = useRef(false);

  useModalBehavior(Boolean(open), onClose, dialogRef);

  if (!open) return null;

  const handleBackdropMouseDown = (e) => {
    backdropMouseDownRef.current = e.target === e.currentTarget;
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && backdropMouseDownRef.current) {
      onClose?.();
    }
    backdropMouseDownRef.current = false;
  };

  const modalTree = (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-obsidian/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={handleBackdropMouseDown}
      onClick={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`animate-broadcast-in flex max-h-[90dvh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-xl border border-line-strong bg-stage shadow-float focus:outline-none sm:rounded-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/60 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/35 bg-gold-500/15 text-gold-400">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <h3
                id={titleId}
                className="truncate font-display text-xl font-bold uppercase tracking-wide text-ink"
              >
                {title}
              </h3>
              {subtitle && <div className="mt-0.5 text-xs text-ink-muted">{subtitle}</div>}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted transition hover:bg-elevated hover:text-ink sm:h-9 sm:w-9"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className={`flex-1 overflow-y-auto ${bodyClassName}`}>{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-panel/40 px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalTree, document.body);
  }

  return modalTree;
}
