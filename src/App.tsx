import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Film,
  Globe,
  History,
  LogIn,
  RotateCcw,
  SquarePen,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AppView,
  BobMode,
  BobMood,
  ChatAttachment,
  ChatMessage,
  ChatSession,
  GroundingSource,
  SiteLanguage,
  ThemePreference,
} from './types';
import {
  createChatSession,
  createId,
  deriveChatTitle,
  formatFileSize,
  isThemeAdminEmail,
  resolveActiveThemes,
  SLEEPY_IDLE_MS,
} from './utils/bobLogic';
import { getTranslations } from './utils/i18n';
import {
  ensureUserProfile,
  deleteChatFromFirestore,
  importLocalSessionToFirestore,
  loadChatMessages,
  loadUserChatThreads,
  persistSingleMessageUpdate,
  persistTurnToFirestore,
  renameChatInFirestore,
  saveUserPreferences,
} from './utils/firestoreChats';
import {
  isProUnlockValid,
  loadActiveChatId,
  loadLanguage,
  loadMode,
  loadProUnlockedAt,
  loadSessions,
  loadSoundEnabled,
  loadThemePreference,
  saveActiveChatId,
  saveLanguage,
  saveMode,
  saveProUnlockedAt,
  saveSessions,
  saveSoundEnabled,
  saveThemePreference,
} from './utils/storage';
import { playBobChime, playBobPop } from './utils/sound';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { Bob } from './components/Bob';
import { ChatDrawer } from './components/ChatDrawer';
import { ChristmasPresents } from './components/ChristmasPresents';
import { Composer } from './components/Composer';
import { EasterDecor } from './components/EasterDecor';
import { HalloweenDecor } from './components/HalloweenDecor';
import { useFirebaseAuth } from './components/FirebaseProvider';
import { LanguageSelector } from './components/LanguageSelector';
import { MarkdownMessage } from './components/MarkdownMessage';
import { ModeToggle } from './components/ModeToggle';
import { ProUnlockModal } from './components/ProUnlockModal';
import { SummerDecor } from './components/SummerDecor';
import { ThemeSelector } from './components/ThemeSelector';
import { WhyBobPage } from './components/WhyBobPage';

export default function App() {
  const {
    user,
    authReady,
    authBusy,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  const [view, setView] = useState<AppView>('chat');
  const [scrollToTrailers, setScrollToTrailers] = useState(false);
  const [isWatchingVideo, setIsWatchingVideo] = useState(false);
  const [seasonTick, setSeasonTick] = useState(0);
  const [themePreference, setThemePreference] = useState<ThemePreference>(() => loadThemePreference());
  const canChooseTheme = isThemeAdminEmail(user?.email);
  const effectiveThemePreference: ThemePreference = canChooseTheme ? themePreference : 'auto';
  const { isWinter, isChristmas, isEaster, isSummer, isHalloween } = useMemo(
    () => resolveActiveThemes(effectiveThemePreference),
    [effectiveThemePreference, seasonTick],
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setSeasonTick((tick) => tick + 1);
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const handleThemeChange = useCallback((nextTheme: ThemePreference) => {
    setThemePreference(nextTheme);
    saveThemePreference(nextTheme);
  }, []);
  const [proUnlockedAt, setProUnlockedAt] = useState<number | null>(() => loadProUnlockedAt(null));
  const [proModalOpen, setProModalOpen] = useState(false);
  const [mode, setMode] = useState<BobMode>(() => loadMode());
  const [language, setLanguage] = useState<SiteLanguage>(() => loadLanguage());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const t = useMemo(() => getTranslations(language), [language]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const handleLanguageChange = useCallback((nextLang: SiteLanguage) => {
    setLanguage(nextLang);
    saveLanguage(nextLang);
  }, []);
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions());
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    const saved = loadActiveChatId();
    const list = loadSessions();
    if (saved && list.some((s) => s.id === saved)) return saved;
    return null;
  });
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [loadingChatId, setLoadingChatId] = useState<string | null>(null);
  const [localImportCount, setLocalImportCount] = useState(0);

  const [inputValue, setInputValue] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [composerFocusTick, setComposerFocusTick] = useState(1);

  // Streaming & Bob animation states
  const [isStreaming, setIsStreaming] = useState(false);
  const [bobMood, setBobMood] = useState<BobMood>('idle');
  const [talkPulse, setTalkPulse] = useState(0);
  const [ingestBurst, setIngestBurst] = useState(0);
  const [hasSeenIntro, setHasSeenIntro] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [isSmUp, setIsSmUp] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(min-width: 640px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setIsSmUp(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const abortControllerRef = useRef<AbortController | null>(null);
  const moodTimeoutRef = useRef<number | null>(null);
  const sleepyTimerRef = useRef<number | null>(null);
  const lastPulseAtRef = useRef(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastPayloadRef = useRef<{ sessionId: string; userMessageId: string; attachments?: ChatAttachment[] } | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const userRef = useRef(user);
  userRef.current = user;
  const profileReadyRef = useRef(false);
  const cloudChatIdsRef = useRef<Set<string>>(new Set());
  const loadedChatIdsRef = useRef<Set<string>>(new Set());
  const selectRequestSeqRef = useRef(0);

  const isPro = mode === 'pro';

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeChatId) ?? null,
    [sessions, activeChatId],
  );
  const messages = activeSession?.messages ?? [];
  const isLoadingActiveChat = loadingChatId !== null && loadingChatId === activeChatId;
  const isLanding = messages.length === 0 && !isLoadingActiveChat;
  const isHavingConversation = view === 'chat' && !isLanding;
  const showSnowfall = isWinter && !isHavingConversation && !(view === 'why' && isWatchingVideo);
  const activeSeason = isWinter
    ? 'winter'
    : isEaster
      ? 'easter'
      : isSummer
        ? 'summer'
        : isHalloween
          ? 'halloween'
          : undefined;

  // Sync data-mode attribute for CSS accent variables
  useEffect(() => {
    document.documentElement.setAttribute('data-mode', mode);
    if (authReady && !user) {
      saveMode(mode);
    }
  }, [authReady, user, mode]);

  useEffect(() => {
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  // Only persist guest chats to localStorage so signing in never overwrites local history
  useEffect(() => {
    if (authReady && !user) {
      saveSessions(sessions);
    }
  }, [authReady, user, sessions]);

  useEffect(() => {
    if (authReady && !user) {
      saveActiveChatId(activeChatId);
    }
  }, [authReady, user, activeChatId]);

  // Load user profile and cloud chat threads on auth change
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    if (!user) {
      profileReadyRef.current = false;
      cloudChatIdsRef.current = new Set();
      loadedChatIdsRef.current = new Set();
      setLocalImportCount(0);
      setLoadingChatId(null);
      setSyncNotice(null);
      const guestUnlockedAt = loadProUnlockedAt(null);
      const guestUnlocked = isProUnlockValid(guestUnlockedAt);
      setProUnlockedAt(guestUnlocked ? guestUnlockedAt : null);
      setMode(guestUnlocked ? loadMode() : 'regular');
      const localList = loadSessions();
      setSessions(localList);
      const savedActive = loadActiveChatId();
      setActiveChatId(savedActive && localList.some((s) => s.id === savedActive) ? savedActive : null);
      return;
    }

    const syncAccount = async () => {
      setSyncBusy(true);
      setSyncNotice(null);
      try {
        const localUnlockedAt = loadProUnlockedAt(user.uid);
        const prefs = await ensureUserProfile(
          user.uid,
          user.displayName || 'Bob friend',
          'regular',
          soundEnabledRef.current,
        );
        if (cancelled) return;
        profileReadyRef.current = true;
        const latestUnlockedAt = Math.max(prefs.proUnlockedAt ?? 0, localUnlockedAt ?? 0) || null;
        const unlocked = isProUnlockValid(latestUnlockedAt);
        if (unlocked && latestUnlockedAt) {
          saveProUnlockedAt(user.uid, latestUnlockedAt);
        } else {
          saveProUnlockedAt(user.uid, null);
        }
        setProUnlockedAt(unlocked ? latestUnlockedAt : null);
        setMode(unlocked ? prefs.preferredMode : 'regular');
        setSoundEnabled(prefs.soundEnabled);

        const cloudThreads = await loadUserChatThreads(user.uid);
        if (cancelled) return;

        const cloudIds = new Set(cloudThreads.map((t) => t.id));
        cloudChatIdsRef.current = cloudIds;
        loadedChatIdsRef.current = new Set();

        const localChats = loadSessions();
        const unsynced = localChats.filter((s) => s.messages.length > 0 && !cloudIds.has(s.id));
        setLocalImportCount(unsynced.length);

        setSessions(cloudThreads);
        setActiveChatId((prev) => (prev && cloudIds.has(prev) ? prev : null));
      } catch {
        if (!cancelled) {
          setSyncNotice('Could not sync your chats right now. Try again in a moment.');
        }
      } finally {
        if (!cancelled) {
          setSyncBusy(false);
        }
      }
    };

    void syncAccount();

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    const t = window.setTimeout(() => setHasSeenIntro(true), 1600);
    return () => window.clearTimeout(t);
  }, []);

  // Auto-scroll to latest message cleanly
  useEffect(() => {
    if (!isLanding && view === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth', block: 'end' });
    }
  }, [messages.length, isStreaming, isLanding, view, activeChatId]);

  // Helper to clear temporary mood return timer
  const clearMoodTimeout = useCallback(() => {
    if (moodTimeoutRef.current !== null) {
      window.clearTimeout(moodTimeoutRef.current);
      moodTimeoutRef.current = null;
    }
  }, []);

  // Sleepy timer: 2 minutes without user activity closes Bob's eyes
  const resetSleepyTimer = useCallback(() => {
    if (sleepyTimerRef.current !== null) {
      window.clearTimeout(sleepyTimerRef.current);
    }
    setBobMood((prev) => (prev === 'sleepy' ? 'idle' : prev));
    sleepyTimerRef.current = window.setTimeout(() => {
      if (!abortControllerRef.current) {
        setBobMood('sleepy');
      }
    }, SLEEPY_IDLE_MS);
  }, []);

  useEffect(() => {
    resetSleepyTimer();
    const events = ['pointerdown', 'pointermove', 'keydown', 'scroll'] as const;
    const onActivity = () => resetSleepyTimer();
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onActivity));
      if (sleepyTimerRef.current !== null) window.clearTimeout(sleepyTimerRef.current);
    };
  }, [resetSleepyTimer]);

  // Listening mood while user focuses or types in composer (when not busy)
  useEffect(() => {
    if (isStreaming) return;
    if (inputFocused || inputValue.trim().length > 0) {
      setBobMood((prev) => (prev === 'happy' || prev === 'unsure' ? prev : 'listening'));
    } else {
      setBobMood((prev) => (prev === 'listening' ? 'idle' : prev));
    }
  }, [inputFocused, inputValue, isStreaming]);

  const handleTransientMood = useCallback(
    (nextMood: 'happy' | 'unsure', durationMs = 1800) => {
      clearMoodTimeout();
      setBobMood(nextMood);
      moodTimeoutRef.current = window.setTimeout(() => {
        setBobMood('idle');
      }, durationMs);
    },
    [clearMoodTimeout],
  );

  const handleBobLand = useCallback(() => {
    playBobPop(soundEnabledRef.current);
  }, []);

  const handleModeChange = useCallback(
    (nextMode: BobMode) => {
      if (nextMode === mode) return;
      const unlocked = isProUnlockValid(proUnlockedAt);
      if (nextMode === 'pro' && !unlocked) {
        setProUnlockedAt(null);
        setProModalOpen(true);
        return;
      }
      setMode(nextMode);
      resetSleepyTimer();
      if (nextMode === 'pro') {
        setLiveAnnouncement(t.chat.proEnabledAnnouncement);
      } else {
        setLiveAnnouncement('Regular Bob enabled.');
        playBobPop(soundEnabledRef.current);
      }
      const activeUser = userRef.current;
      if (activeUser && profileReadyRef.current) {
        void saveUserPreferences(
          activeUser.uid,
          activeUser.displayName || 'Bob friend',
          nextMode,
          soundEnabledRef.current,
          unlocked ? proUnlockedAt : null,
        ).catch(() => {
          setSyncNotice('Could not save your mode preference.');
        });
      }
    },
    [mode, proUnlockedAt, resetSleepyTimer],
  );

  const handleProUnlocked = useCallback(() => {
    const activeUser = userRef.current;
    const now = Date.now();
    saveProUnlockedAt(activeUser?.uid ?? null, now);
    setProUnlockedAt(now);
    setProModalOpen(false);
    setMode('pro');
    resetSleepyTimer();
    setLiveAnnouncement(t.chat.proUnlockedAnnouncement);
    if (activeUser && profileReadyRef.current) {
      void saveUserPreferences(
        activeUser.uid,
        activeUser.displayName || 'Bob friend',
        'pro',
        soundEnabledRef.current,
        now,
      ).catch(() => {
        setSyncNotice('Could not save your Pro unlock.');
      });
    }
  }, [resetSleepyTimer]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) playBobPop(true);
    const activeUser = userRef.current;
    if (activeUser && profileReadyRef.current) {
      void saveUserPreferences(
        activeUser.uid,
        activeUser.displayName || 'Bob friend',
        modeRef.current,
        next,
      ).catch(() => {
        setSyncNotice('Could not save your sound preference.');
      });
    }
  };

  const stopStream = useCallback(() => {
    const controller = abortControllerRef.current;
    if (controller) {
      controller.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setBobMood('idle');
  }, []);

  const updateSessionMessages = useCallback(
    (sessionId: string, updater: (prev: ChatMessage[]) => ChatMessage[], maybeTitle?: string) => {
      setSessions((prev) => {
        const idx = prev.findIndex((s) => s.id === sessionId);
        if (idx === -1) return prev;
        const target = prev[idx];
        const nextMessages = updater(target.messages);
        const updated: ChatSession = {
          ...target,
          title: maybeTitle ?? target.title,
          updatedAt: Date.now(),
          messages: nextMessages,
        };
        const rest = prev.filter((s) => s.id !== sessionId);
        return [updated, ...rest];
      });
    },
    [],
  );

  const streamReply = useCallback(
    async (
      sessionId: string,
      historyForApi: ChatMessage[],
      assistantMessageId: string,
      activeAttachments?: ChatAttachment[],
      persistMeta?: {
        title: string;
        userMsg?: ChatMessage;
        isRegenerate?: boolean;
        totalMessageCount: number;
      },
    ) => {
      stopStream();
      clearMoodTimeout();

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);
      setBobMood('thinking');

      const activeMode = modeRef.current;

      const requestMessages = historyForApi
        .filter((m) => !m.error && (m.text.trim().length > 0 || (m.attachments && m.attachments.length > 0)))
        .map((m, idx, arr) => {
          const isLast = idx === arr.length - 1;
          return {
            role: m.role,
            text: m.text,
            ...(isLast && m.role === 'user' && activeAttachments && activeAttachments.length > 0
              ? {
                  attachments: activeAttachments.map((a) => ({
                    name: a.name,
                    mimeType: a.mimeType,
                    ...(a.data ? { data: a.data } : {}),
                    ...(a.uploadId ? { uploadId: a.uploadId, size: a.size } : {}),
                  })),
                }
              : {}),
          };
        });

      let accumulated = '';
      let receivedSources: GroundingSource[] = [];
      let hadError = false;
      let finalAssistantSnapshot: ChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        text: '',
        createdAt: Date.now(),
        mode: activeMode,
      };

      const persistFinalReply = async (assistantResult: ChatMessage) => {
        const activeUser = userRef.current;
        if (!activeUser || !persistMeta) return;
        try {
          if (persistMeta.isRegenerate) {
            if (cloudChatIdsRef.current.has(sessionId)) {
              await persistSingleMessageUpdate(
                activeUser.uid,
                sessionId,
                assistantResult,
                activeMode,
              );
            }
          } else if (persistMeta.userMsg) {
            const isNewChatDoc = !cloudChatIdsRef.current.has(sessionId);
            await persistTurnToFirestore(
              activeUser.uid,
              sessionId,
              persistMeta.title,
              isNewChatDoc,
              persistMeta.userMsg,
              assistantResult,
              persistMeta.totalMessageCount,
              activeMode,
            );
            cloudChatIdsRef.current.add(sessionId);
            loadedChatIdsRef.current.add(sessionId);
          }
        } catch {
          setSyncNotice('Reply shown, but cloud sync failed for this turn.');
        }
      };

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode: activeMode,
            messages: requestMessages,
          }),
        });

        if (!response.ok) {
          let errMsg = `Something broke on my side (HTTP ${response.status}). Try again?`;
          if (response.status === 413) {
            errMsg = 'That message or attachment is too large for the server to accept (413).';
          }
          try {
            const payload = (await response.json()) as { error?: string };
            if (payload && typeof payload.error === 'string' && payload.error.trim()) {
              errMsg = payload.error.trim();
            }
          } catch {
            // keep status-aware fallback error
          }
          hadError = true;
          finalAssistantSnapshot = {
            ...finalAssistantSnapshot,
            text: errMsg,
            error: true,
            searching: false,
          };
          updateSessionMessages(sessionId, (msgs) =>
            msgs.map((m) =>
              m.id === assistantMessageId
                ? { ...m, text: errMsg, error: true, searching: false }
                : m,
            ),
          );
          handleTransientMood('unsure', 2400);
          setLiveAnnouncement(errMsg);
          await persistFinalReply(finalAssistantSnapshot);
          return;
        }

        if (!response.body) {
          throw new Error('Missing response stream');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';

          for (const chunk of parts) {
            const lines = chunk.split('\n');
            for (const line of lines) {
              if (!line.startsWith('data:')) continue;
              const rawJson = line.slice(5).trim();
              if (!rawJson) continue;

              let event: Record<string, unknown>;
              try {
                event = JSON.parse(rawJson) as Record<string, unknown>;
              } catch {
                continue;
              }

              if (event.type === 'meta' && typeof event.searching === 'boolean') {
                const isSearching = event.searching;
                updateSessionMessages(sessionId, (msgs) =>
                  msgs.map((m) =>
                    m.id === assistantMessageId ? { ...m, searching: isSearching } : m,
                  ),
                );
              } else if (event.type === 'delta' && typeof event.text === 'string') {
                accumulated += event.text;
                setBobMood('talking');
                const now = Date.now();
                if (now - lastPulseAtRef.current > 210) {
                  lastPulseAtRef.current = now;
                  setTalkPulse((p) => p + 1);
                }
                const snapshot = accumulated;
                finalAssistantSnapshot = {
                  ...finalAssistantSnapshot,
                  text: snapshot,
                  searching: false,
                };
                updateSessionMessages(sessionId, (msgs) =>
                  msgs.map((m) =>
                    m.id === assistantMessageId
                      ? { ...m, text: snapshot, searching: false }
                      : m,
                  ),
                );
              } else if (event.type === 'sources' && Array.isArray(event.sources)) {
                receivedSources = event.sources as GroundingSource[];
                const srcSnapshot = receivedSources;
                finalAssistantSnapshot = {
                  ...finalAssistantSnapshot,
                  sources: srcSnapshot,
                };
                updateSessionMessages(sessionId, (msgs) =>
                  msgs.map((m) =>
                    m.id === assistantMessageId ? { ...m, sources: srcSnapshot } : m,
                  ),
                );
              } else if (event.type === 'error') {
                hadError = true;
                const msg =
                  typeof event.message === 'string' && event.message.trim()
                    ? event.message.trim()
                    : 'Something broke on my side. Try again?';
                const errText = accumulated ? `${accumulated}\n\n${msg}` : msg;
                finalAssistantSnapshot = {
                  ...finalAssistantSnapshot,
                  text: errText,
                  error: true,
                  searching: false,
                };
                updateSessionMessages(sessionId, (msgs) =>
                  msgs.map((m) =>
                    m.id === assistantMessageId
                      ? {
                          ...m,
                          text: errText,
                          error: true,
                          searching: false,
                        }
                      : m,
                  ),
                );
                handleTransientMood('unsure', 2400);
                setLiveAnnouncement(msg);
              }
            }
          }
        }

        if (!hadError) {
          if (!accumulated.trim()) {
            const blankText = 'No idea. Something came back blank—try asking again?';
            finalAssistantSnapshot = {
              ...finalAssistantSnapshot,
              text: blankText,
              error: true,
              searching: false,
            };
            updateSessionMessages(sessionId, (msgs) =>
              msgs.map((m) =>
                m.id === assistantMessageId
                  ? { ...m, text: blankText, error: true, searching: false }
                  : m,
              ),
            );
            handleTransientMood('unsure', 2200);
          } else {
            const lower = accumulated.toLowerCase();
            const soundsUnsure =
              lower.startsWith('no idea') ||
              lower.includes("can't see") ||
              lower.includes("don't know");
            handleTransientMood(soundsUnsure ? 'unsure' : 'happy', 1700);
            playBobChime(soundEnabledRef.current, activeMode === 'pro');
            setLiveAnnouncement(`Bob replied: ${accumulated.slice(0, 180)}`);
          }
        }

        await persistFinalReply(finalAssistantSnapshot);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          const stoppedText = accumulated || 'Stopped.';
          finalAssistantSnapshot = {
            ...finalAssistantSnapshot,
            text: stoppedText,
            stopped: true,
            searching: false,
          };
          updateSessionMessages(sessionId, (msgs) =>
            msgs.map((m) =>
              m.id === assistantMessageId
                ? {
                    ...m,
                    text: stoppedText,
                    stopped: true,
                    searching: false,
                  }
                : m,
            ),
          );
          setBobMood('idle');
          await persistFinalReply(finalAssistantSnapshot);
          return;
        }
        const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
        const fallback = `Something broke on my side${detail}. Try again?`;
        finalAssistantSnapshot = {
          ...finalAssistantSnapshot,
          text: fallback,
          error: true,
          searching: false,
        };
        updateSessionMessages(sessionId, (msgs) =>
          msgs.map((m) =>
            m.id === assistantMessageId
              ? { ...m, text: fallback, error: true, searching: false }
              : m,
          ),
        );
        handleTransientMood('unsure', 2400);
        setLiveAnnouncement(fallback);
        await persistFinalReply(finalAssistantSnapshot);
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsStreaming(false);
        }
      }
    },
    [clearMoodTimeout, handleTransientMood, stopStream, updateSessionMessages],
  );

  const sendMessage = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? inputValue).trim();
      const outgoingAttachments = overrideText ? [] : attachments;
      if (!text && outgoingAttachments.length === 0) return;

      resetSleepyTimer();
      setFileNotice(null);
      setSyncNotice(null);

      let targetSessionId = activeChatId;
      let existingMessages: ChatMessage[] = [];
      let nextTitle: string | undefined;
      let effectiveTitle = 'New chat';

      if (!targetSessionId || !sessions.some((s) => s.id === targetSessionId)) {
        const fresh = createChatSession();
        fresh.title = deriveChatTitle(text || outgoingAttachments[0]?.name || 'File chat');
        effectiveTitle = fresh.title;
        targetSessionId = fresh.id;
        setSessions((prev) => [fresh, ...prev]);
        setActiveChatId(fresh.id);
      } else {
        const found = sessions.find((s) => s.id === targetSessionId);
        existingMessages = found?.messages ?? [];
        effectiveTitle = found?.title || 'New chat';
        if (existingMessages.length === 0) {
          nextTitle = deriveChatTitle(text || outgoingAttachments[0]?.name || 'File chat');
          effectiveTitle = nextTitle;
        }
      }

      const userMsg: ChatMessage = {
        id: createId('msg'),
        role: 'user',
        text,
        createdAt: Date.now(),
        attachments:
          outgoingAttachments.length > 0
            ? outgoingAttachments.map(({ id, name, mimeType, size, previewUrl }) => ({
                id,
                name,
                mimeType,
                size,
                previewUrl,
              }))
            : undefined,
      };

      const assistantMsg: ChatMessage = {
        id: createId('msg'),
        role: 'assistant',
        text: '',
        createdAt: Date.now(),
        mode: modeRef.current,
      };

      lastPayloadRef.current = {
        sessionId: targetSessionId,
        userMessageId: userMsg.id,
        attachments: outgoingAttachments.length > 0 ? outgoingAttachments : undefined,
      };

      if (!overrideText) setInputValue('');
      setAttachments([]);

      const nextHistoryForApi = [...existingMessages, userMsg];
      updateSessionMessages(
        targetSessionId,
        (msgs) => [...msgs, userMsg, assistantMsg],
        nextTitle,
      );

      await streamReply(targetSessionId, nextHistoryForApi, assistantMsg.id, outgoingAttachments, {
        title: effectiveTitle,
        userMsg,
        isRegenerate: false,
        totalMessageCount: nextHistoryForApi.length + 1,
      });
    },
    [activeChatId, attachments, inputValue, resetSleepyTimer, sessions, streamReply, updateSessionMessages],
  );

  const handleRegenerate = useCallback(async () => {
    if (!activeSession || isStreaming) return;
    const msgs = activeSession.messages;
    if (msgs.length === 0) return;

    // Find the last user message
    let lastUserIdx = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === 'user') {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx === -1) return;

    const keptHistory = msgs.slice(0, lastUserIdx + 1);
    const existingAssistant = msgs.slice(lastUserIdx + 1).find((m) => m.role === 'assistant');
    const reuseId = existingAssistant && cloudChatIdsRef.current.has(activeSession.id)
      ? existingAssistant.id
      : createId('msg');

    const assistantMsg: ChatMessage = {
      id: reuseId,
      role: 'assistant',
      text: '',
      createdAt: Date.now(),
      mode: modeRef.current,
    };

    const retryAttachments =
      lastPayloadRef.current?.sessionId === activeSession.id &&
      lastPayloadRef.current?.userMessageId === msgs[lastUserIdx].id
        ? lastPayloadRef.current.attachments
        : undefined;

    updateSessionMessages(activeSession.id, () => [...keptHistory, assistantMsg]);
    await streamReply(activeSession.id, keptHistory, assistantMsg.id, retryAttachments, {
      title: activeSession.title,
      isRegenerate: Boolean(existingAssistant && cloudChatIdsRef.current.has(activeSession.id)),
      userMsg: msgs[lastUserIdx],
      totalMessageCount: keptHistory.length + 1,
    });
  }, [activeSession, isStreaming, streamReply, updateSessionMessages]);

  const handleNewChat = useCallback(() => {
    stopStream();
    clearMoodTimeout();
    setActiveChatId(null);
    setInputValue('');
    setAttachments([]);
    setFileNotice(null);
    setBobMood('idle');
    setView('chat');
    setComposerFocusTick((t) => t + 1);
  }, [clearMoodTimeout, stopStream]);

  const handleSelectChat = useCallback(
    (id: string) => {
      stopStream();
      setActiveChatId(id);
      setFileNotice(null);
      setSyncNotice(null);
      setView('chat');
      setBobMood('idle');

      const activeUser = userRef.current;
      if (
        activeUser &&
        cloudChatIdsRef.current.has(id) &&
        !loadedChatIdsRef.current.has(id)
      ) {
        const reqSeq = ++selectRequestSeqRef.current;
        setLoadingChatId(id);
        void loadChatMessages(activeUser.uid, id)
          .then((cloudMessages) => {
            if (reqSeq !== selectRequestSeqRef.current) return;
            loadedChatIdsRef.current.add(id);
            setSessions((prev) =>
              prev.map((s) => (s.id === id ? { ...s, messages: cloudMessages } : s)),
            );
          })
          .catch(() => {
            if (reqSeq !== selectRequestSeqRef.current) return;
            setSyncNotice('Could not load messages for this chat.');
          })
          .finally(() => {
            if (reqSeq === selectRequestSeqRef.current) {
              setLoadingChatId(null);
            }
          });
      }
    },
    [stopStream],
  );

  const handleRenameChat = useCallback((id: string, title: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title, updatedAt: Date.now() } : s)),
    );
    const activeUser = userRef.current;
    if (activeUser && cloudChatIdsRef.current.has(id)) {
      void renameChatInFirestore(id, title).catch(() => {
        setSyncNotice('Could not rename chat in cloud storage.');
      });
    }
  }, []);

  const handleDeleteChat = useCallback(
    (id: string) => {
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeChatId === id) {
        stopStream();
        setActiveChatId(null);
      }
      const activeUser = userRef.current;
      if (activeUser && cloudChatIdsRef.current.has(id)) {
        cloudChatIdsRef.current.delete(id);
        loadedChatIdsRef.current.delete(id);
        void deleteChatFromFirestore(activeUser.uid, id).catch(() => {
          setSyncNotice('Could not delete chat from cloud storage.');
        });
      }
    },
    [activeChatId, stopStream],
  );

  const handleImportLocalChats = useCallback(async () => {
    const activeUser = userRef.current;
    if (!activeUser) return;
    setSyncBusy(true);
    setSyncNotice(null);
    try {
      const localChats = loadSessions();
      const unsynced = localChats.filter(
        (s) => s.messages.length > 0 && !cloudChatIdsRef.current.has(s.id),
      );
      for (const localSession of unsynced) {
        await importLocalSessionToFirestore(activeUser.uid, localSession);
        cloudChatIdsRef.current.add(localSession.id);
      }
      const refreshed = await loadUserChatThreads(activeUser.uid);
      cloudChatIdsRef.current = new Set(refreshed.map((t) => t.id));
      setSessions((prev) => {
        const prevMap = new Map(prev.map((s) => [s.id, s]));
        return refreshed.map((t) => {
          const existing = prevMap.get(t.id);
          return existing && loadedChatIdsRef.current.has(t.id)
            ? { ...t, messages: existing.messages }
            : t;
        });
      });
      setLocalImportCount(0);
    } catch {
      setSyncNotice('Some local chats could not be synced right now.');
    } finally {
      setSyncBusy(false);
    }
  }, []);

  const handleAddAttachments = useCallback(
    (newFiles: ChatAttachment[]) => {
      setFileNotice(null);
      setAttachments((prev) => [...prev, ...newFiles].slice(0, 3));
      setIngestBurst((n) => n + 1);
      handleTransientMood('happy', 1100);
      playBobPop(soundEnabledRef.current);
    },
    [handleTransientMood],
  );

  const handleCopyMessage = useCallback(async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedMessageId(msg.id);
      window.setTimeout(() => setCopiedMessageId(null), 1600);
    } catch {
      // ignore
    }
  }, []);

  // Determine the last assistant message id for Regenerate button placement
  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') return messages[i].id;
    }
    return null;
  }, [messages]);

  if (view === 'why') {
    return (
      <div
        className="relative min-h-screen bg-black text-[#F5F2EC]"
        data-mode={mode}
        data-season={activeSeason}
      >
        <AmbientBackdrop
          mode={mode}
          bobCentered={false}
          winterTheme={isWinter}
          christmasTheme={isChristmas}
          easterTheme={isEaster}
          summerTheme={isSummer}
          halloweenTheme={isHalloween}
          showSnowfall={showSnowfall}
        />
        {isEaster && <EasterDecor hideBunny={isWatchingVideo} />}
        {isHalloween && <HalloweenDecor />}
        <WhyBobPage
          mode={mode}
          language={language}
          onLanguageChange={handleLanguageChange}
          canChooseTheme={canChooseTheme}
          themePreference={themePreference}
          onThemeChange={handleThemeChange}
          scrollToTrailers={scrollToTrailers}
          onVideoPlayingChange={setIsWatchingVideo}
          christmasTheme={isChristmas}
          summerTheme={isSummer}
          easterTheme={isEaster}
          halloweenTheme={isHalloween}
          onTalkToBob={() => {
            setIsWatchingVideo(false);
            setScrollToTrailers(false);
            setView('chat');
            setComposerFocusTick((t) => t + 1);
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="relative min-h-[100dvh] flex flex-col bg-black text-[#F5F2EC] font-bob-body"
      data-mode={mode}
      data-season={activeSeason}
    >
      <AmbientBackdrop
        mode={mode}
        bobCentered={isLanding}
        winterTheme={isWinter}
        christmasTheme={isChristmas}
        easterTheme={isEaster}
        summerTheme={isSummer}
        halloweenTheme={isHalloween}
        showSnowfall={showSnowfall}
      />
      {isEaster && <EasterDecor />}
      {isHalloween && <HalloweenDecor />}

      {/* Screen reader live announcement for streaming replies */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* Minimal top header */}
      <header className="relative z-30 flex items-center justify-between gap-4 px-5 md:px-10 h-16 shrink-0">
        <button
          type="button"
          onClick={handleNewChat}
          className="font-bob-display text-lg tracking-tight whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          style={{ color: isPro ? '#FFD16B' : '#F5F2EC' }}
          aria-label={t.header.bobHomeAria}
        >
          Bob
        </button>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Primary">
          <button
            type="button"
            onClick={() => {
              setScrollToTrailers(false);
              setView('why');
            }}
            className="px-2.5 sm:px-3 py-2 text-xs sm:text-sm text-[#8C8C92] hover:text-[#F5F2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.header.whyBob}
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={t.header.openHistoryAria}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full text-xs sm:text-sm text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">{t.header.history}</span>
          </button>

          {canChooseTheme && (
            <ThemeSelector
              theme={themePreference}
              mode={mode}
              onChange={handleThemeChange}
            />
          )}

          <LanguageSelector
            language={language}
            mode={mode}
            ariaLabel={t.languageMenuLabel}
            onChange={handleLanguageChange}
          />

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? t.header.muteSoundAria : t.header.enableSoundAria}
            aria-pressed={soundEnabled}
            title={soundEnabled ? t.header.soundOnTitle : t.header.soundOffTitle}
            className="p-2 rounded-full text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/8 transition-colors shrink-0 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleNewChat}
            aria-label={t.header.newChatAria}
            title={t.header.newChatAria}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full text-xs sm:text-sm text-[#F5F2EC] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SquarePen className="w-4 h-4" />
            <span className="hidden sm:inline">{t.header.newChat}</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t.header.openAccountAria}
              title={user.displayName || 'Account'}
              className="ml-0.5 w-8 h-8 rounded-full bg-[#1C1C24] hover:bg-[#282834] text-xs font-semibold text-[#F5F2EC] flex items-center justify-center overflow-hidden shrink-0 transition-colors cursor-pointer"
              style={{ boxShadow: isPro ? '0 0 0 1px rgba(255,209,107,0.55)' : '0 0 0 1px rgba(245,242,236,0.16)' }}
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account avatar'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}</span>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy || !authReady}
              onClick={() => void signInWithGoogle()}
              aria-label={t.header.signInAria}
              className="ml-0.5 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium text-[#F5F2EC] bg-[#16161C] hover:bg-[#23232D] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              style={{ boxShadow: '0 0 0 1px rgba(245,242,236,0.12)' }}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{authBusy ? t.header.signingIn : t.header.signIn}</span>
            </button>
          )}
        </nav>
      </header>

      {/* Non-blocking auth / sync notice banner */}
      {(authError || syncNotice) && (
        <div
          role="alert"
          className="relative z-30 mx-auto mt-1 mb-1 max-w-[680px] w-[calc(100%-2rem)] flex items-center justify-between gap-3 rounded-2xl bg-[#1D1719] px-4 py-2.5 text-xs text-[#F5F2EC]"
          style={{ boxShadow: '0 0 0 1px rgba(224,71,46,0.4)' }}
        >
          <span>{authError ?? syncNotice}</span>
          <button
            type="button"
            aria-label={t.header.dismissNoticeAria}
            onClick={() => {
              clearAuthError();
              setSyncNotice(null);
            }}
            className="p-1 rounded-full text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/10 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* MAIN CONTENT */}
      {isLanding ? (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 pb-8 pt-2">
          <div className="w-full max-w-[680px] flex flex-col items-center text-center">
            {/* Large centered Bob with intro reveal */}
            <div className="mb-3 sm:mb-4">
              <Bob
                mood={bobMood}
                mode={mode}
                size={isSmUp ? 248 : 210}
                intro={!hasSeenIntro}
                talkPulse={talkPulse}
                ingestBurst={ingestBurst}
                onLand={handleBobLand}
                christmasTheme={isChristmas}
                summerTheme={isSummer}
                easterTheme={isEaster}
                halloweenTheme={isHalloween}
              />
            </div>

            {/* Letter-by-letter springing headline */}
            <h1
              aria-label={t.landing.headline}
              className="font-bob-display text-[clamp(2.25rem,6vw,3.6rem)] leading-[1.06] tracking-[-0.02em] text-[#F5F2EC] mb-2.5 sm:whitespace-nowrap"
            >
              {(() => {
                let charIndex = 0;
                return t.landing.headline.split(' ').map((word, wordIdx, words) => (
                  <span
                    key={`${language}-word-${wordIdx}`}
                    className="inline-block whitespace-nowrap"
                  >
                    {word.split('').map((char) => {
                      const idx = charIndex++;
                      return (
                        <span
                          key={`${language}-${char}-${idx}`}
                          aria-hidden="true"
                          className="inline-block animate-letter-spring"
                          style={{
                            animationDelay: `${hasSeenIntro ? 0 : 720 + idx * 38}ms`,
                          }}
                        >
                          {char}
                        </span>
                      );
                    })}
                    {wordIdx < words.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="inline-block"
                        style={{ minWidth: '0.28em' }}
                      >
                        {' '}
                      </span>
                    )}
                  </span>
                ));
              })()}
            </h1>

            <p className="text-[16px] sm:text-[18px] text-[#8C8C92] mb-8">
              {t.landing.subtitle}
            </p>

            {/* Primary rounded composer */}
            <div className="w-full">
              <Composer
                key={`landing-${composerFocusTick}`}
                mode={mode}
                language={language}
                value={inputValue}
                attachments={attachments}
                isStreaming={isStreaming}
                isLanding
                autoFocus
                winterTheme={isWinter}
                summerTheme={isSummer}
                onChange={setInputValue}
                onAddAttachments={handleAddAttachments}
                onRemoveAttachment={(id) =>
                  setAttachments((prev) => prev.filter((a) => a.id !== id))
                }
                onFileError={setFileNotice}
                onSubmit={() => void sendMessage()}
                onStop={stopStream}
                onFocusChange={setInputFocused}
              />
              {fileNotice && (
                <p role="alert" className="mt-2.5 text-xs text-[#E0472E]">
                  {fileNotice}
                </p>
              )}
            </div>

            {/* Four suggestion chips */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {t.landing.suggestionChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendMessage(chip)}
                  className="rounded-full bg-[#15151A] px-4 py-2 text-xs sm:text-[13px] text-[#F5F2EC]/88 hover:text-white hover:bg-[#22222A] transition-colors whitespace-nowrap cursor-pointer"
                  style={{ boxShadow: '0 0 0 1px rgba(245,242,236,0.09)' }}
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* REGULAR / PRO mode toggle */}
            <div className="mt-9">
              <ModeToggle mode={mode} language={language} onChange={handleModeChange} showCaption />
            </div>

            <button
              type="button"
              onClick={() => {
                setScrollToTrailers(true);
                setView('why');
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-[#8C8C92] hover:text-[#F5F2EC] bg-white/[0.04] hover:bg-white/[0.08] transition-colors cursor-pointer"
              style={{ boxShadow: '0 0 0 1px rgba(245,242,236,0.08)' }}
            >
              <Film className="w-3.5 h-3.5" style={{ color: isPro ? '#FFD16B' : '#E0472E' }} />
              <span>{t.landing.watchTrailers}</span>
            </button>
          </div>
        </main>
      ) : (
        <main className="relative z-10 flex-1 flex flex-col min-h-0">
          {/* Chat companion band: Bob glided up beside the conversation on desktop, centered at top on phones */}
          <div className="relative z-20 shrink-0 px-4 sm:px-6 pt-1 pb-3">
            <div className="max-w-[780px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4">
              <div className="flex items-center gap-3">
                <Bob
                  mood={bobMood}
                  mode={mode}
                  size={84}
                  talkPulse={talkPulse}
                  ingestBurst={ingestBurst}
                  onLand={handleBobLand}
                  christmasTheme={isChristmas}
                  summerTheme={isSummer}
                  easterTheme={isEaster}
                  halloweenTheme={isHalloween}
                  className="transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
                <div className="text-left">
                  <p className="font-bob-display text-sm leading-tight text-[#F5F2EC]">
                    {isPro ? t.chat.bobProName : t.chat.bobName}
                  </p>
                  <p className="text-xs text-[#8C8C92] mt-0.5 truncate max-w-[180px] sm:max-w-[260px]">
                    {activeSession?.title}
                  </p>
                </div>
              </div>

              <ModeToggle mode={mode} language={language} onChange={handleModeChange} showCaption={false} compact />
            </div>
          </div>

          {/* Conversation messages */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-6 pt-2">
            <div className="max-w-[760px] mx-auto space-y-5">
              {isLoadingActiveChat && messages.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#8C8C92]">
                  {t.chat.loadingChat}
                </div>
              ) : null}
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isLastAssistant = msg.id === lastAssistantId;
                const isProBubble = !isUser && (msg.mode === 'pro' || (msg.mode === undefined && isPro));
                const showThinkingDots = !isUser && !msg.text && !msg.error;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col animate-message-pop ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    {/* User attachment labels */}
                    {isUser && msg.attachments && msg.attachments.length > 0 && (
                      <div className="flex flex-wrap justify-end gap-2 mb-2">
                        {msg.attachments.map((att) => (
                          <div
                            key={att.id}
                            className="inline-flex items-center gap-2 rounded-2xl bg-[#1D1D24] px-2.5 py-1.5 text-xs text-[#F5F2EC]"
                          >
                            {att.previewUrl ? (
                              <img
                                src={att.previewUrl}
                                alt={att.name}
                                className="w-7 h-7 rounded-lg object-cover"
                              />
                            ) : (
                              <FileText className="w-3.5 h-3.5 text-[#8C8C92]" />
                            )}
                            <span className="truncate max-w-[150px]">{att.name}</span>
                            <span className="text-[#8C8C92] tabular-nums">
                              {formatFileSize(att.size)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Message bubble */}
                    <div
                      className={`max-w-[90%] sm:max-w-[82%] rounded-[24px] px-4.5 py-3 ${
                        isUser
                          ? 'bg-[#33333B] text-[#F5F2EC] rounded-br-[8px]'
                          : msg.error
                            ? 'bg-[#1D1719] text-[#F5F2EC] rounded-bl-[8px]'
                            : isProBubble
                              ? 'bg-[#FFD16B] text-[#111115] rounded-bl-[8px]'
                              : 'bg-[#E0472E] text-white rounded-bl-[8px]'
                      }`}
                      style={
                        msg.error
                          ? { boxShadow: '0 0 0 1px rgba(224,71,46,0.4)' }
                          : undefined
                      }
                    >
                      {isUser ? (
                        <p className="text-[15.5px] leading-relaxed whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      ) : showThinkingDots ? (
                        <div className="flex items-center gap-1.5 py-1.5 px-1 text-sm opacity-90">
                          <span>{msg.searching ? t.chat.checkingWeb : t.chat.thinking}</span>
                          <span className="inline-flex gap-1 ml-0.5" aria-hidden="true">
                            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80 animate-pulse" />
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-pulse"
                              style={{ animationDelay: '180ms' }}
                            />
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-current opacity-40 animate-pulse"
                              style={{ animationDelay: '360ms' }}
                            />
                          </span>
                        </div>
                      ) : (
                        <MarkdownMessage text={msg.text} isProBubble={isProBubble && !msg.error} />
                      )}
                    </div>

                    {/* Grounding sources rendered as small clean links showing the website searched */}
                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 px-1 text-xs text-[#8C8C92]">
                        <span className="inline-flex items-center gap-1">
                          <Globe className="w-3 h-3 shrink-0" />
                          <span>{t.chat.sources}</span>
                        </span>
                        {msg.sources.map((src) => {
                          let hostname = '';
                          try {
                            hostname = new URL(src.url).hostname.replace(/^www\./, '');
                          } catch {
                            hostname = '';
                          }
                          const showHostname =
                            hostname &&
                            !src.title.toLowerCase().includes(hostname.toLowerCase());
                          return (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={src.url}
                              className="inline-flex items-center gap-1.5 rounded-full bg-white/6 hover:bg-white/12 px-2.5 py-0.5 text-[#F5F2EC]/85 hover:text-white transition-colors"
                            >
                              <span className="truncate max-w-[160px]">{src.title}</span>
                              {showHostname && (
                                <span className="text-[11px] text-[#8C8C92] shrink-0">
                                  ({hostname})
                                </span>
                              )}
                              <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                            </a>
                          );
                        })}
                      </div>
                    )}

                    {/* Assistant message controls: Copy / Regenerate / Retry */}
                    {!isUser && msg.text && !(isStreaming && isLastAssistant) && (
                      <div className="mt-1.5 flex items-center gap-1 px-1">
                        {!msg.error && (
                          <button
                            type="button"
                            onClick={() => void handleCopyMessage(msg)}
                            aria-label={t.chat.copyAria}
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/8 transition-colors cursor-pointer"
                          >
                            {copiedMessageId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>{t.chat.copied}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>{t.chat.copy}</span>
                              </>
                            )}
                          </button>
                        )}

                        {isLastAssistant && (
                          <button
                            type="button"
                            onClick={() => void handleRegenerate()}
                            aria-label={msg.error ? t.chat.retryAria : t.chat.regenerateAria}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                              msg.error
                                ? isPro
                                  ? 'bg-[#FFD16B] text-[#111115] font-semibold hover:bg-[#FFDC8C]'
                                  : 'bg-[#E0472E] text-white font-semibold hover:bg-[#EE563C]'
                                : 'text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/8'
                            }`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{msg.error ? t.chat.retry : t.chat.regenerate}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Sticky bottom composer — stays neatly above mobile keyboard */}
          <div className="sticky bottom-0 z-20 shrink-0 bg-gradient-to-t from-black via-black/95 to-transparent pt-3 px-4 sm:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="max-w-[760px] mx-auto">
              <Composer
                key={`chat-${composerFocusTick}`}
                mode={mode}
                language={language}
                value={inputValue}
                attachments={attachments}
                isStreaming={isStreaming}
                autoFocus={false}
                winterTheme={isWinter}
                summerTheme={isSummer}
                onChange={setInputValue}
                onAddAttachments={handleAddAttachments}
                onRemoveAttachment={(id) =>
                  setAttachments((prev) => prev.filter((a) => a.id !== id))
                }
                onFileError={setFileNotice}
                onSubmit={() => void sendMessage()}
                onStop={stopStream}
                onFocusChange={setInputFocused}
              />
              {fileNotice && (
                <p role="alert" className="mt-2 text-xs text-center text-[#E0472E]">
                  {fileNotice}
                </p>
              )}
              <p className="mt-2.5 text-[11px] text-center text-[#8C8C92]/90 leading-snug">
                {t.chat.disclaimer}
              </p>
            </div>
          </div>
        </main>
      )}

      {/* Footer on landing state */}
      {isLanding && (
        <footer className="relative z-10 px-6 pb-6 pt-2 text-center">
          <p className="text-[11px] text-[#8C8C92]/90 max-w-xl mx-auto leading-relaxed">
            {t.chat.disclaimer}
          </p>
        </footer>
      )}

      {/* Christmas presents at the bottom of the page (Dec 20 - Dec 31) */}
      {isChristmas && (
        <ChristmasPresents
          variant="fixed"
          className={isLanding ? '' : 'hidden lg:flex'}
        />
      )}

      {/* Summer beach scene at the bottom of the page (Jun 21 - Sep 22) */}
      {isSummer && (
        <SummerDecor
          variant="fixed"
          className={isLanding ? '' : 'hidden lg:flex'}
        />
      )}

      {/* Slide-over chat history drawer */}
      <ChatDrawer
        open={drawerOpen}
        mode={mode}
        language={language}
        sessions={sessions}
        activeChatId={activeChatId}
        user={user}
        authBusy={authBusy}
        syncBusy={syncBusy}
        localImportCount={localImportCount}
        onClose={() => setDrawerOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        onSignIn={() => void signInWithGoogle()}
        onSignOut={() => void signOutUser()}
        onImportLocalChats={() => void handleImportLocalChats()}
      />

      <ProUnlockModal
        open={proModalOpen}
        language={language}
        accountLabel={user ? user.email || user.displayName || 'your account' : null}
        onClose={() => setProModalOpen(false)}
        onUnlocked={handleProUnlocked}
      />
    </div>
  );
}
