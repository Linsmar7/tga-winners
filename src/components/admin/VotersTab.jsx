import React, { useState } from 'react';
import { Trash2, KeyRound, Check, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import ConfirmModal from '../ui/ConfirmModal';

export default function VotersTab({
  voters = [],
  users = [],
  selectedEditionId,
  onReload,
  notify,
}) {
  const [resetTarget, setResetTarget] = useState(null); // { id, username }
  const [newPassword, setNewPassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null); // { id, nickname }
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDeleteVoter = async () => {
    if (!confirmDelete || deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/voters/${confirmDelete.id}`, { method: 'DELETE' });
      await onReload(selectedEditionId);
      notify(`Participante "${confirmDelete.nickname}" removido.`);
      setConfirmDelete(null);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || newPassword.length < 4) return;
    try {
      await apiFetch(`/api/admin/users/${resetTarget.id}/reset-password`, {
        method: 'PUT',
        body: { new_password: newPassword },
      });
      notify(`Senha de "${resetTarget.username}" redefinida com sucesso!`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-stage overflow-hidden rounded-xl">
        <div className="border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
            Palpites desta Edição{' '}
            <span className="tabular-score font-mono text-sm text-gold-400">({voters.length})</span>
          </h2>
        </div>

        {voters.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-muted">
            Nenhum participante registrou palpites nesta edição ainda.
          </div>
        ) : (
          <div className="divide-y divide-line/80">
            {voters.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5"
              >
                <div>
                  <p className="font-bold text-ink">{v.nickname}</p>
                  <p className="font-mono text-[11px] text-ink-dim">
                    Atualizado em {new Date(v.updated_at).toLocaleString('pt-BR')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmDelete({ id: v.id, nickname: v.nickname })}
                  aria-label={`Remover ${v.nickname}`}
                  className="rounded-lg border border-line bg-obsidian p-2 text-ink-muted transition hover:border-crimson-500/45 hover:text-crimson-300"
                  title="Remover participante da edição"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="surface-stage overflow-hidden rounded-xl">
        <div className="border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
            Contas Cadastradas{' '}
            <span className="tabular-score font-mono text-sm text-gold-400">({users.length})</span>
          </h2>
          <p className="text-xs text-ink-muted">
            Redefina a senha de um amigo caso ele esqueça o acesso
          </p>
        </div>

        {users.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-muted">
            Nenhuma conta cadastrada ainda.
          </div>
        ) : (
          <div className="divide-y divide-line/80">
            {users.map((u) => {
              const isResetting = resetTarget?.id === u.id;
              return (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5"
                >
                  <div>
                    <p className="font-bold text-ink">{u.username}</p>
                    <p className="font-mono text-[11px] text-ink-dim">
                      Criado em {new Date(u.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>

                  {isResetting ? (
                    <form onSubmit={handleResetPassword} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        required
                        minLength={4}
                        aria-label={`Nova senha para ${u.username}`}
                        placeholder="Nova senha (min 4)"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-40 rounded-lg border border-line-control bg-obsidian px-2.5 py-1.5 text-xs text-ink placeholder-ink-dim focus:border-gold-500"
                      />
                      <button
                        type="submit"
                        aria-label="Confirmar nova senha"
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-500 text-obsidian hover:bg-gold-400"
                        title="Confirmar nova senha"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancelar redefinição de senha"
                        onClick={() => {
                          setResetTarget(null);
                          setNewPassword('');
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-line-strong text-ink-muted hover:text-ink"
                        title="Cancelar"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget({ id: u.id, username: u.username });
                        setNewPassword('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-gold-500/45 hover:text-gold-300"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Redefinir senha</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      <ConfirmModal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleConfirmDeleteVoter}
        title="Remover participante?"
        description={
          confirmDelete
            ? `Remover os palpites de "${confirmDelete.nickname}" nesta edição? A conta do usuário continuará ativa.`
            : ''
        }
        confirmLabel="Remover palpites"
        loading={deleting}
      />
    </div>
  );
}
