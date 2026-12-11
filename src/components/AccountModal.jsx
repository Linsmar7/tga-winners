import React, { useState } from 'react';
import { AlertCircle, Check, Eye, EyeOff, KeyRound, Loader2, User } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import Modal from './ui/Modal';

export default function AccountModal({ open, onClose }) {
  const { user, changePassword, changeUsername } = useAuth();
  const [tab, setTab] = useState('profile'); // 'profile' | 'password'
  const [newUsername, setNewUsername] = useState(user?.username || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  if (!open || !user) return null;

  const handleSaveUsername = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await changeUsername(newUsername.trim());
      setFeedback({ type: 'success', text: 'Apelido atualizado em todas as edições!' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', text: 'A confirmação da nova senha não confere.' });
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', text: 'Senha alterada com sucesso!' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={User}
      title="Minha Conta"
      subtitle={user.username}
      maxWidth="max-w-md"
    >
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg border border-line bg-obsidian p-1">
        <button
          type="button"
          onClick={() => {
            setTab('profile');
            setNewUsername(user.username);
            setFeedback(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-bold transition ${
            tab === 'profile'
              ? 'bg-elevated text-ink ring-1 ring-line-strong'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <User className="h-3.5 w-3.5" />
          <span>Apelido</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('password');
            setFeedback(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-bold transition ${
            tab === 'password'
              ? 'bg-elevated text-ink ring-1 ring-line-strong'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span>Trocar Senha</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mb-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-live-500/35 bg-live-500/15 text-live-300'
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

      {tab === 'profile' ? (
        <form onSubmit={handleSaveUsername} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-muted">
              Novo nome de usuário / apelido no ranking
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={30}
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="w-full rounded-lg border border-line bg-obsidian px-3.5 py-2.5 text-sm text-ink transition focus:border-gold-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Salvar apelido</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleSavePassword} className="space-y-3.5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-muted">Senha atual</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-line bg-obsidian px-3.5 py-2.5 pr-10 text-sm text-ink transition focus:border-gold-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-dim hover:text-ink"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-muted">Nova senha</label>
            <input
              type={showPass ? 'text' : 'password'}
              required
              minLength={4}
              maxLength={100}
              placeholder="Mínimo 4 caracteres"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-line bg-obsidian px-3.5 py-2.5 text-sm text-ink placeholder-ink-dim transition focus:border-gold-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-muted">
              Confirmar nova senha
            </label>
            <input
              type={showPass ? 'text' : 'password'}
              required
              minLength={4}
              maxLength={100}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-line bg-obsidian px-3.5 py-2.5 text-sm text-ink transition focus:border-gold-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-bold text-obsidian transition hover:bg-gold-400 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Atualizar senha</span>
          </button>
        </form>
      )}
    </Modal>
  );
}
