import { useEffect, useRef, useState } from 'react';
import { Check, Cloud, LogIn, LogOut, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { BobMode, ChatSession, SiteLanguage } from '../types';
import { formatRelativeTime, getTranslations } from '../utils/i18n';

interface ChatDrawerProps {
  open: boolean;
  mode: BobMode;
  language?: SiteLanguage;
  sessions: ChatSession[];
  activeChatId: string | null;
  user: User | null;
  authBusy: boolean;
  syncBusy: boolean;
  localImportCount: number;
  onClose: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onImportLocalChats: () => void;
}

export function ChatDrawer({
  open,
  mode,
  language = 'en',
  sessions,
  activeChatId,
  user,
  authBusy,
  syncBusy,
  localImportCount,
  onClose,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onSignIn,
  onSignOut,
  onImportLocalChats,
}: ChatDrawerProps) {
  const isPro = mode === 'pro';
  const t = getTranslations(language).drawer;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setEditingId(null);
      setConfirmDeleteId(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingId) setEditingId(null);
        else if (confirmDeleteId) setConfirmDeleteId(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, editingId, confirmDeleteId, onClose]);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  if (!open) return null;

  const commitRename = (id: string) => {
    const cleaned = draftTitle.trim();
    if (cleaned) onRenameChat(id, cleaned.slice(0, 80));
    setEditingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label={t.dialogAria}>
      {/* Backdrop */}
      <button
        type="button"
        aria-label={t.closeBackdropAria}
        onClick={onClose}
        className="flex-1 bg-black/75 cursor-default"
      />

      {/* Drawer panel */}
      <aside className="relative z-10 w-[min(360px,88vw)] h-full bg-[#0E0E12] text-[#F5F2EC] border-l border-white/10 flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="font-bob-display text-lg tracking-tight">{t.title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="p-2 rounded-full text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/8 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 pb-2 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className={`w-full flex items-center justify-center gap-2 rounded-full py-2.5 px-4 text-sm font-semibold transition-colors cursor-pointer ${
              isPro
                ? 'bg-[#FFD16B] text-[#111115] hover:bg-[#FFDC8C]'
                : 'bg-[#E0472E] text-white hover:bg-[#EE563C]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{t.newChat}</span>
          </button>

          {user && localImportCount > 0 && (
            <button
              type="button"
              disabled={syncBusy}
              onClick={onImportLocalChats}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#191921] hover:bg-[#22222C] py-2 px-4 text-xs text-[#F5F2EC] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {syncBusy
                  ? t.syncingLocal
                  : t.syncLocalChats(localImportCount)}
              </span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {sessions.length === 0 ? (
            <p className="px-3 py-10 text-center text-sm text-[#8C8C92]">
              {t.emptyState}
            </p>
          ) : (
            sessions.map((session) => {
              const isActive = session.id === activeChatId;
              const isEditing = editingId === session.id;
              const isConfirmingDelete = confirmDeleteId === session.id;

              return (
                <div
                  key={session.id}
                  className={`group rounded-2xl px-3 py-2.5 transition-colors ${
                    isActive ? 'bg-[#1D1D24]' : 'hover:bg-[#15151B]'
                  }`}
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitRename(session.id);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        ref={editInputRef}
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        aria-label={t.renameAria}
                        className="flex-1 min-w-0 rounded-lg bg-[#0A0A0D] px-2.5 py-1.5 text-sm text-[#F5F2EC] border border-white/15"
                      />
                      <button
                        type="submit"
                        aria-label={t.saveNameAria}
                        className="p-1.5 rounded-lg text-[#F5F2EC] hover:bg-white/10 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={t.cancelRenameAria}
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded-lg text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/10 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </form>
                  ) : isConfirmingDelete ? (
                    <div className="flex items-center justify-between gap-2 py-0.5">
                      <span className="text-xs text-[#F5F2EC]">{t.deleteConfirm}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteChat(session.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-full bg-[#E0472E] px-3 py-1 text-xs font-semibold text-white hover:bg-[#EE563C] cursor-pointer"
                        >
                          {t.delete}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full bg-white/10 px-3 py-1 text-xs text-[#F5F2EC] hover:bg-white/15 cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChat(session.id);
                          onClose();
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer py-0.5"
                      >
                        <div className="text-sm font-medium text-[#F5F2EC] truncate">
                          {session.title}
                        </div>
                        <div className="text-xs text-[#8C8C92] mt-0.5 tabular-nums">
                          {session.messages.length > 0
                            ? `${session.messages.length} ${session.messages.length === 1 ? t.msgSingular : t.msgPlural} · `
                            : ''}
                          {formatRelativeTime(session.updatedAt, language)}
                        </div>
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          aria-label={t.renameItemAria(session.title)}
                          onClick={() => {
                            setConfirmDeleteId(null);
                            setDraftTitle(session.title);
                            setEditingId(session.id);
                          }}
                          className="p-2 rounded-full text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={t.deleteItemAria(session.title)}
                          onClick={() => {
                            setEditingId(null);
                            setConfirmDeleteId(session.id);
                          }}
                          className="p-2 rounded-full text-[#8C8C92] hover:text-[#E0472E] hover:bg-white/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Account & sync footer inside drawer */}
        <div className="px-4 py-3.5 border-t border-white/10 bg-[#0B0B0F]">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Account avatar'}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#24242C] flex items-center justify-center text-xs font-semibold shrink-0">
                    {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#F5F2EC] truncate">
                    {user.displayName || user.email}
                  </p>
                  <p className="text-[11px] text-[#8C8C92] flex items-center gap-1">
                    <Cloud className="w-3 h-3" />
                    <span>{t.syncedWithFirebase}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                aria-label={t.signOutAria}
                className="p-2 rounded-full text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignIn}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1C1C24] hover:bg-[#262632] py-2.5 px-4 text-xs font-semibold text-[#F5F2EC] transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{authBusy ? t.signingIn : t.signInToSync}</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
