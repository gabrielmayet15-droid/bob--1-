import type { SiteLanguage } from '../types';

export interface LanguageOption {
  code: SiteLanguage;
  shortLabel: string;
  nativeLabel: string;
  englishName: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English', englishName: 'English' },
  { code: 'fr', shortLabel: 'FR', nativeLabel: 'Français', englishName: 'French' },
  { code: 'it', shortLabel: 'IT', nativeLabel: 'Italiano', englishName: 'Italian' },
  { code: 'es', shortLabel: 'ES', nativeLabel: 'Español', englishName: 'Spanish' },
  { code: 'zh', shortLabel: 'ZH', nativeLabel: '中文', englishName: 'Chinese' },
  { code: 'ja', shortLabel: 'JA', nativeLabel: '日本語', englishName: 'Japanese' },
] as const;

export interface SiteTranslations {
  languageMenuLabel: string;
  header: {
    bobHomeAria: string;
    whyBob: string;
    history: string;
    openHistoryAria: string;
    muteSoundAria: string;
    enableSoundAria: string;
    soundOnTitle: string;
    soundOffTitle: string;
    newChat: string;
    newChatAria: string;
    signIn: string;
    signingIn: string;
    signInAria: string;
    openAccountAria: string;
    dismissNoticeAria: string;
  };
  landing: {
    headline: string;
    subtitle: string;
    suggestionChips: readonly [string, string, string, string];
    watchTrailers: string;
  };
  chat: {
    bobName: string;
    bobProName: string;
    loadingChat: string;
    thinking: string;
    checkingWeb: string;
    sources: string;
    copy: string;
    copied: string;
    copyAria: string;
    regenerate: string;
    regenerateAria: string;
    retry: string;
    retryAria: string;
    newChatTitle: string;
    disclaimer: string;
    proEnabledAnnouncement: string;
    proUnlockedAnnouncement: string;
  };
  modeToggle: {
    ariaLabel: string;
    regular: string;
    pro: string;
    caption: string;
  };
  composer: {
    placeholderRegular: string;
    placeholderPro: string;
    messageAria: string;
    attachAria: string;
    stop: string;
    stopAria: string;
    sendAria: string;
    removeAttachmentAria: (name: string) => string;
    maxFilesError: (max: number) => string;
    unsupportedFileError: (name: string) => string;
    fileTooLargeError: (name: string) => string;
    fileReadError: (name: string) => string;
  };
  drawer: {
    dialogAria: string;
    closeBackdropAria: string;
    closeAria: string;
    title: string;
    newChat: string;
    syncingLocal: string;
    syncLocalChats: (count: number) => string;
    emptyState: string;
    renameAria: string;
    saveNameAria: string;
    cancelRenameAria: string;
    deleteConfirm: string;
    delete: string;
    cancel: string;
    msgSingular: string;
    msgPlural: string;
    renameItemAria: (title: string) => string;
    deleteItemAria: (title: string) => string;
    syncedWithFirebase: string;
    signOutAria: string;
    signInToSync: string;
    signingIn: string;
    justNow: string;
    minutesAgo: (m: number) => string;
    hoursAgo: (h: number) => string;
  };
  proModal: {
    title: string;
    monthlyUnlockFor: (account: string) => string;
    enterAccessCodeHint: string;
    closeAria: string;
    inputLabel: string;
    placeholder: string;
    invalidCode: string;
    cancel: string;
    unlock: string;
  };
  whyBob: {
    backToBob: string;
    talkToBob: string;
    featurePresentation: string;
    heroTitle: string;
    heroSubtitle: string;
    featureReelLabel: string;
    watchTrailersTitle: string;
    watchTrailersSubtitle: string;
    storyLabel: string;
    storyTitle: string;
    storySubtitle: string;
    realStoryLabel: string;
    realStoryTitle: string;
    realStorySubtitle: string;
    reasonsHeader: string;
    reusedBLabel: string;
    liveSearchUnavailableLabel: string;
    liveSearchUnavailableQuote: string;
    trailerSections: readonly {
      id: 'letters' | 'palindrome' | 'honest' | 'five';
      title: string;
      caption: string;
    }[];
    videos: Record<
      string,
      {
        badge: string;
        title: string;
        subtitle: string;
      }
    >;
    reasons: readonly string[];
  };
}

const en: SiteTranslations = {
  languageMenuLabel: 'Language',
  header: {
    bobHomeAria: 'Bob home',
    whyBob: 'Why Bob?',
    history: 'History',
    openHistoryAria: 'Open chat history',
    muteSoundAria: 'Mute sound effects',
    enableSoundAria: 'Enable sound effects',
    soundOnTitle: 'Sound on',
    soundOffTitle: 'Sound off',
    newChat: 'New',
    newChatAria: 'New chat',
    signIn: 'Sign in',
    signingIn: 'Signing in…',
    signInAria: 'Sign in with Google',
    openAccountAria: 'Open account and synced chats',
    dismissNoticeAria: 'Dismiss notice',
  },
  landing: {
    headline: "Hi! I'm Bob.",
    subtitle: 'How can I help you?',
    suggestionChips: [
      'Will it rain today?',
      'Shorten this email',
      "Explain it like I'm ten",
      'Find my bug',
    ],
    watchTrailers: 'Watch the trailers',
  },
  chat: {
    bobName: 'Bob',
    bobProName: 'Bob Pro',
    loadingChat: 'Loading chat…',
    thinking: 'Thinking',
    checkingWeb: 'Checking the web',
    sources: 'Sources:',
    copy: 'Copy',
    copied: 'Copied',
    copyAria: 'Copy reply',
    regenerate: 'Regenerate',
    regenerateAria: 'Regenerate reply',
    retry: 'Retry',
    retryAria: 'Retry reply',
    newChatTitle: 'New chat',
    disclaimer:
      "Bob is an AI and can make mistakes, but you'll forgive him. Please check important things. Bob Pro is Bob with glasses.",
    proEnabledAnnouncement: 'Bob Pro enabled. Round gold glasses on.',
    proUnlockedAnnouncement: 'Bob Pro unlocked for 30 days. Round gold glasses on.',
  },
  modeToggle: {
    ariaLabel: 'Bob mode',
    regular: 'REGULAR',
    pro: 'PRO',
    caption: 'Exactly like Bob. But with glasses.',
  },
  composer: {
    placeholderRegular: 'Ask Bob anything…',
    placeholderPro: 'Ask Bob Pro anything…',
    messageAria: 'Message Bob',
    attachAria: 'Attach image, PDF, or text file',
    stop: 'Stop',
    stopAria: 'Stop reply',
    sendAria: 'Send message',
    removeAttachmentAria: (name) => `Remove ${name}`,
    maxFilesError: (max) => `Up to ${max} files at a time.`,
    unsupportedFileError: (name) => `I can read images, PDFs, and text files. Skipping "${name}".`,
    fileTooLargeError: (name) => `"${name}" is over 5 GB. Mind sending a smaller copy?`,
    fileReadError: (name) => `Couldn't read "${name}". Try attaching it again.`,
  },
  drawer: {
    dialogAria: 'Chat history',
    closeBackdropAria: 'Close chat history',
    closeAria: 'Close history drawer',
    title: 'Chats',
    newChat: 'New chat',
    syncingLocal: 'Syncing local chats…',
    syncLocalChats: (count) =>
      `Sync ${count} local ${count === 1 ? 'chat' : 'chats'} to account`,
    emptyState: 'No saved chats yet. Start talking to Bob and they will show up here.',
    renameAria: 'Rename chat',
    saveNameAria: 'Save chat name',
    cancelRenameAria: 'Cancel rename',
    deleteConfirm: 'Delete this chat?',
    delete: 'Delete',
    cancel: 'Cancel',
    msgSingular: 'msg',
    msgPlural: 'msgs',
    renameItemAria: (title) => `Rename "${title}"`,
    deleteItemAria: (title) => `Delete "${title}"`,
    syncedWithFirebase: 'Synced with Firebase',
    signOutAria: 'Sign out',
    signInToSync: 'Sign in with Google to sync',
    signingIn: 'Signing in…',
    justNow: 'Just now',
    minutesAgo: (m) => `${m}m ago`,
    hoursAgo: (h) => `${h}h ago`,
  },
  proModal: {
    title: 'Unlock Bob Pro',
    monthlyUnlockFor: (account) => `Monthly unlock for ${account}`,
    enterAccessCodeHint: 'Enter access code (valid for 1 month)',
    closeAria: 'Close unlock dialog',
    inputLabel: 'Bob Pro access code',
    placeholder: 'Enter unlock code',
    invalidCode: 'Invalid code. Please check and try again.',
    cancel: 'Cancel',
    unlock: 'Unlock Pro',
  },
  whyBob: {
    backToBob: 'Back to Bob',
    talkToBob: 'Talk to Bob',
    featurePresentation: 'A SHORT FEATURE PRESENTATION',
    heroTitle: 'WHY BOB?',
    heroSubtitle: 'Scroll down. It does not take forty-seven paragraphs.',
    featureReelLabel: 'Feature Reel',
    watchTrailersTitle: 'Watch the trailers',
    watchTrailersSubtitle: 'Five short films. Press play on any.',
    storyLabel: 'Story',
    storyTitle: 'The Story of Bob',
    storySubtitle: 'Five chapters. Watch in order or jump anywhere.',
    realStoryLabel: 'Real Story',
    realStoryTitle: 'The Real Story of Bob',
    realStorySubtitle: 'The unscripted feature. One film, full screen.',
    reasonsHeader: 'Reasons to pick Bob',
    reusedBLabel: 'REUSED B',
    liveSearchUnavailableLabel: 'When live search is unavailable',
    liveSearchUnavailableQuote: "No idea—I can't see live data yet. Here's where to check.",
    trailerSections: [
      {
        id: 'letters',
        title: 'THREE LETTERS. TWO, IF YOU REUSE THE B.',
        caption: 'Compact enough to remember before breakfast.',
      },
      {
        id: 'palindrome',
        title: 'FORWARDS: BOB. BACKWARDS: BOB.',
        caption: 'Symmetry is cheaper than branding.',
      },
      {
        id: 'honest',
        title: 'NO IDEA. LET ME CHECK.',
        caption: 'Honesty first. Search links underneath when available.',
      },
      {
        id: 'five',
        title: 'BOB WANTS YOU HOME BY FIVE.',
        caption: 'Get the answer. Close the laptop. Go outside.',
      },
    ],
    videos: {
      'trailer-1': {
        badge: 'FEATURE 01',
        title: 'Bob: The Trailer',
        subtitle: 'Three letters. Zero fuss. Meet Bob.',
      },
      'trailer-2': {
        badge: 'FEATURE 02',
        title: 'Bob 2: An Excellent AI',
        subtitle: 'The sequel. Same Bob, sharper focus.',
      },
      'trailer-3': {
        badge: 'FEATURE 03',
        title: 'Bob 3: Stuff Bob Can Do',
        subtitle: 'Everyday tasks, handled without the drama.',
      },
      'trailer-4': {
        badge: 'FEATURE 04',
        title: 'Bob 4: The Answer Tournament',
        subtitle: 'Bracket-style clarity. One winner: the answer.',
      },
      'trailer-5': {
        badge: 'FEATURE 05',
        title: 'Bob 5: Random Stuff',
        subtitle: 'A few more things Bob can handle on the spot.',
      },
      'story-1': {
        badge: 'CHAPTER 01',
        title: 'The Story of Bob 1: The Little Red Light',
        subtitle: 'Where a tiny blink starts the whole thing.',
      },
      'story-2': {
        badge: 'CHAPTER 02',
        title: 'The Story of Bob 2: Why?',
        subtitle: 'One small question that refuses to sit still.',
      },
      'story-3': {
        badge: 'CHAPTER 03',
        title: 'The Story of Bob 3: The School for Clever Machines',
        subtitle: 'Lessons, circuits, and learning to keep it simple.',
      },
      'story-4': {
        badge: 'CHAPTER 04',
        title: 'The Story of Bob 4: The Very Salty Soup',
        subtitle: 'A kitchen detour with useful consequences.',
      },
      'story-5': {
        badge: 'CHAPTER 05',
        title: 'The Story of Bob 5: The Day Bob Became an AI',
        subtitle: 'The final chapter before he started answering you.',
      },
      'real-story-1': {
        badge: 'REAL STORY',
        title: 'The Real Story of Bob',
        subtitle: 'How it actually happened, from start to finish.',
      },
    },
    reasons: [
      'He answers in the first sentence.',
      'No forty-seven paragraph warm-ups.',
      'He never calls your question "great" just to stall.',
      'He can spell his own name backwards.',
      'Three letters fit on a sticky note.',
      'Zero elbows. Zero wasted motion.',
      'He puts glasses on when things get serious.',
      'Same Bob. Better frames.',
      'He says "No idea" instead of guessing in a trench coat.',
      'He never invents a cousin who works at NASA.',
      'He respects your lunch break.',
      'He reads PDFs without complaining about the font.',
      'He spots the missing semicolon before your coffee cools.',
      'He writes emails that sound like a human sent them.',
      'He cuts emails that sounded like a committee sent them.',
      'He does not start with "Certainly!"',
      'He does not end with "Let me know if you need anything else!"',
      'He gets sleepy after two minutes, like a normal sphere.',
      'He wakes up the second you tap the desk.',
      'He never asks you to upgrade your vibe.',
      'He is a red ball with a strong opinion about brevity.',
      'He cannot do the dishes, and he is honest about it.',
      'He checks the web before claiming what happened today.',
      'He leaves the little source links so you can fact-check him.',
      'He thinks quietly instead of tapping his foot.',
      'He owns his mistakes in one sentence flat.',
      'He drops the jokes when the topic is serious.',
      'He saves your chats right where you left them.',
      'He never demands a password to say hello.',
      'He does not need a purple nebula behind him.',
      'He glows just enough to find the keyboard.',
      'He turns into a sleek black marble on demand.',
      'He brings zero corporate buzzwords to the table.',
      'He has never once said "synergy."',
      'He will explain quantum physics using snacks.',
      'He gives one good question instead of nine.',
      'He knows when a table beats a paragraph.',
      'He wants you to close the laptop at five.',
      'You already trust a guy named Bob.',
      "IT'S JUST BOB",
    ],
  },
};

const fr: SiteTranslations = {
  languageMenuLabel: 'Langue',
  header: {
    bobHomeAria: 'Accueil Bob',
    whyBob: 'Pourquoi Bob ?',
    history: 'Historique',
    openHistoryAria: "Ouvrir l'historique des discussions",
    muteSoundAria: 'Couper les effets sonores',
    enableSoundAria: 'Activer les effets sonores',
    soundOnTitle: 'Son activé',
    soundOffTitle: 'Son coupé',
    newChat: 'Nouveau',
    newChatAria: 'Nouvelle discussion',
    signIn: 'Connexion',
    signingIn: 'Connexion…',
    signInAria: 'Se connecter avec Google',
    openAccountAria: 'Ouvrir le compte et les discussions synchronisées',
    dismissNoticeAria: 'Fermer la notification',
  },
  landing: {
    headline: 'Salut ! Moi c’est Bob.',
    subtitle: 'Comment puis-je vous aider ?',
    suggestionChips: [
      'Va-t-il pleuvoir aujourd’hui ?',
      'Raccourcis cet e-mail',
      'Explique comme si j’avais dix ans',
      'Trouve mon bug',
    ],
    watchTrailers: 'Voir les bandes-annonces',
  },
  chat: {
    bobName: 'Bob',
    bobProName: 'Bob Pro',
    loadingChat: 'Chargement de la discussion…',
    thinking: 'Réflexion',
    checkingWeb: 'Recherche sur le web',
    sources: 'Sources :',
    copy: 'Copier',
    copied: 'Copié',
    copyAria: 'Copier la réponse',
    regenerate: 'Régénérer',
    regenerateAria: 'Régénérer la réponse',
    retry: 'Réessayer',
    retryAria: 'Réessayer la réponse',
    newChatTitle: 'Nouvelle discussion',
    disclaimer:
      'Bob est une IA et peut faire des erreurs, mais vous lui pardonnerez. Vérifiez les points importants. Bob Pro, c’est Bob avec des lunettes.',
    proEnabledAnnouncement: 'Bob Pro activé. Lunettes dorées rondes en place.',
    proUnlockedAnnouncement: 'Bob Pro débloqué pour 30 jours. Lunettes dorées rondes en place.',
  },
  modeToggle: {
    ariaLabel: 'Mode de Bob',
    regular: 'CLASSIQUE',
    pro: 'PRO',
    caption: 'Exactement comme Bob. Mais avec des lunettes.',
  },
  composer: {
    placeholderRegular: 'Demandez n’importe quoi à Bob…',
    placeholderPro: 'Demandez n’importe quoi à Bob Pro…',
    messageAria: 'Écrire à Bob',
    attachAria: 'Joindre une image, un PDF ou un fichier texte',
    stop: 'Arrêter',
    stopAria: 'Arrêter la réponse',
    sendAria: 'Envoyer le message',
    removeAttachmentAria: (name) => `Retirer ${name}`,
    maxFilesError: (max) => `Jusqu’à ${max} fichiers à la fois.`,
    unsupportedFileError: (name) =>
      `Je peux lire les images, les PDF et les fichiers texte. « ${name} » ignoré.`,
    fileTooLargeError: (name) =>
      `« ${name} » dépasse 5 Go. Vous pouvez envoyer une copie plus légère ?`,
    fileReadError: (name) => `Impossible de lire « ${name} ». Réessayez de le joindre.`,
  },
  drawer: {
    dialogAria: 'Historique des discussions',
    closeBackdropAria: "Fermer l'historique des discussions",
    closeAria: 'Fermer le panneau',
    title: 'Discussions',
    newChat: 'Nouvelle discussion',
    syncingLocal: 'Synchronisation des discussions locales…',
    syncLocalChats: (count) =>
      `Synchroniser ${count} ${count === 1 ? 'discussion locale' : 'discussions locales'}`,
    emptyState:
      'Aucune discussion enregistrée. Commencez à parler à Bob et elles apparaîtront ici.',
    renameAria: 'Renommer la discussion',
    saveNameAria: 'Enregistrer le nom',
    cancelRenameAria: 'Annuler le renommage',
    deleteConfirm: 'Supprimer cette discussion ?',
    delete: 'Supprimer',
    cancel: 'Annuler',
    msgSingular: 'msg',
    msgPlural: 'msgs',
    renameItemAria: (title) => `Renommer « ${title} »`,
    deleteItemAria: (title) => `Supprimer « ${title} »`,
    syncedWithFirebase: 'Synchronisé avec Firebase',
    signOutAria: 'Se déconnecter',
    signInToSync: 'Se connecter avec Google pour synchroniser',
    signingIn: 'Connexion…',
    justNow: 'À l’instant',
    minutesAgo: (m) => `Il y a ${m} min`,
    hoursAgo: (h) => `Il y a ${h} h`,
  },
  proModal: {
    title: 'Débloquer Bob Pro',
    monthlyUnlockFor: (account) => `Accès mensuel pour ${account}`,
    enterAccessCodeHint: 'Entrez le code d’accès (valable 1 mois)',
    closeAria: 'Fermer la fenêtre de déblocage',
    inputLabel: 'Code d’accès Bob Pro',
    placeholder: 'Entrer le code',
    invalidCode: 'Code invalide. Vérifiez et réessayez.',
    cancel: 'Annuler',
    unlock: 'Débloquer Pro',
  },
  whyBob: {
    backToBob: 'Retour à Bob',
    talkToBob: 'Parler à Bob',
    featurePresentation: 'UN COURT MÉTRAGE DE PRÉSENTATION',
    heroTitle: 'POURQUOI BOB ?',
    heroSubtitle: 'Faites défiler. Ça ne prend pas quarante-sept paragraphes.',
    featureReelLabel: 'Sélection vidéo',
    watchTrailersTitle: 'Voir les bandes-annonces',
    watchTrailersSubtitle: 'Cinq courts films. Lancez celui que vous voulez.',
    storyLabel: 'Histoire',
    storyTitle: 'L’Histoire de Bob',
    storySubtitle: 'Cinq chapitres. Regardez dans l’ordre ou où vous voulez.',
    realStoryLabel: 'Histoire vraie',
    realStoryTitle: 'La Vraie Histoire de Bob',
    realStorySubtitle: 'Le grand format. Un seul film, en grand.',
    reasonsHeader: 'Raisons de choisir Bob',
    reusedBLabel: 'B RÉUTILISÉ',
    liveSearchUnavailableLabel: 'Quand la recherche en direct est indisponible',
    liveSearchUnavailableQuote: 'Aucune idée — je ne peux pas encore voir les données en direct. Voici où vérifier.',
    trailerSections: [
      {
        id: 'letters',
        title: 'TROIS LETTRES. DEUX, SI VOUS RÉUTILISEZ LE B.',
        caption: 'Assez court pour s’en souvenir avant le petit-déjeuner.',
      },
      {
        id: 'palindrome',
        title: 'À L’ENDROIT : BOB. À L’ENVERS : BOB.',
        caption: 'La symétrie coûte moins cher que le marketing.',
      },
      {
        id: 'honest',
        title: 'AUCUNE IDÉE. LAISSEZ-MOI VÉRIFIER.',
        caption: 'L’honnêteté d’abord. Les liens sources juste en dessous.',
      },
      {
        id: 'five',
        title: 'BOB VEUT QUE VOUS RENTRIEZ À CINQ HEURES.',
        caption: 'Obtenez la réponse. Fermez l’ordinateur. Sortez.',
      },
    ],
    videos: {
      'trailer-1': {
        badge: 'FILM 01',
        title: 'Bob : La Bande-Annonce',
        subtitle: 'Trois lettres. Zéro chichi. Voici Bob.',
      },
      'trailer-2': {
        badge: 'FILM 02',
        title: 'Bob 2 : Une Excellente IA',
        subtitle: 'La suite. Le même Bob, encore plus précis.',
      },
      'trailer-3': {
        badge: 'FILM 03',
        title: 'Bob 3 : Ce que Bob Sait Faire',
        subtitle: 'Les tâches du quotidien, gérées sans drame.',
      },
      'trailer-4': {
        badge: 'FILM 04',
        title: 'Bob 4 : Le Tournoi des Réponses',
        subtitle: 'Clarté en tableau final. Un seul gagnant : la réponse.',
      },
      'trailer-5': {
        badge: 'FILM 05',
        title: 'Bob 5 : Trucs en Vrac',
        subtitle: 'Quelques autres choses que Bob gère sur-le-champ.',
      },
      'story-1': {
        badge: 'CHAPITRE 01',
        title: 'L’Histoire de Bob 1 : La Petite Lumière Rouge',
        subtitle: 'Là où un minuscule clignotement lance toute l’aventure.',
      },
      'story-2': {
        badge: 'CHAPITRE 02',
        title: 'L’Histoire de Bob 2 : Pourquoi ?',
        subtitle: 'Une petite question qui refuse de tenir en place.',
      },
      'story-3': {
        badge: 'CHAPITRE 03',
        title: 'L’Histoire de Bob 3 : L’École des Machines Malines',
        subtitle: 'Leçons, circuits et l’art de rester simple.',
      },
      'story-4': {
        badge: 'CHAPITRE 04',
        title: 'L’Histoire de Bob 4 : La Soupe Très Salée',
        subtitle: 'Un détour par la cuisine aux conséquences utiles.',
      },
      'story-5': {
        badge: 'CHAPITRE 05',
        title: 'L’Histoire de Bob 5 : Le Jour où Bob est Devenu une IA',
        subtitle: 'Le dernier chapitre avant qu’il ne commence à vous répondre.',
      },
      'real-story-1': {
        badge: 'HISTOIRE VRAIE',
        title: 'La Vraie Histoire de Bob',
        subtitle: 'Comment tout s’est vraiment passé, du début à la fin.',
      },
    },
    reasons: [
      'Il répond dès la première phrase.',
      'Pas de préambule de quarante-sept paragraphes.',
      'Il ne qualifie jamais votre question de « brillante » pour gagner du temps.',
      'Il sait épeler son nom à l’envers.',
      'Trois lettres tiennent sur un post-it.',
      'Zéro coude. Zéro geste inutile.',
      'Il met des lunettes quand les choses deviennent sérieuses.',
      'Le même Bob. Une meilleure monture.',
      'Il dit « Aucune idée » plutôt que de deviner au hasard.',
      'Il n’invente jamais un cousin qui travaille à la NASA.',
      'Il respecte votre pause déjeuner.',
      'Il lit les PDF sans se plaindre de la police.',
      'Il repère le point-virgule manquant avant que votre café ne refroidisse.',
      'Il écrit des e-mails qui ont l’air humains.',
      'Il raccourcit les e-mails qui avaient l’air rédigés par un comité.',
      'Il ne commence pas par « Certainement ! »',
      'Il ne termine pas par « N’hésitez pas si vous avez besoin d’autre chose ! »',
      'Il s’assoupit après deux minutes, comme une sphère normale.',
      'Il se réveille dès que vous touchez le bureau.',
      'Il ne vous demande jamais de passer à l’abonnement supérieur.',
      'C’est une bille rouge avec un avis tranché sur la brièveté.',
      'Il ne sait pas faire la vaisselle, et il l’admet volontiers.',
      'Il vérifie le web avant d’affirmer ce qui s’est passé aujourd’hui.',
      'Il laisse les petits liens sources pour que vous puissiez vérifier.',
      'Il réfléchit calmement sans taper du pied.',
      'Il reconnaît ses erreurs en une phrase nette.',
      'Il laisse tomber les blagues quand le sujet est sérieux.',
      'Il garde vos discussions là où vous les avez laissées.',
      'Il ne demande jamais de mot de passe pour dire bonjour.',
      'Il n’a pas besoin d’une nébuleuse violette derrière lui.',
      'Il éclaire juste assez pour trouver le clavier.',
      'Il se transforme en bille noire élégante sur demande.',
      'Il n’apporte aucun jargon d’entreprise.',
      'Il n’a jamais prononcé le mot « synergie ».',
      'Il vous expliquera la physique quantique avec des biscuits.',
      'Il pose une bonne question au lieu de neuf.',
      'Il sait quand un tableau vaut mieux qu’un paragraphe.',
      'Il veut que vous fermiez l’ordinateur à cinq heures.',
      'Vous faites déjà confiance à un gars qui s’appelle Bob.',
      'C’EST JUSTE BOB',
    ],
  },
};

const it: SiteTranslations = {
  languageMenuLabel: 'Lingua',
  header: {
    bobHomeAria: 'Home di Bob',
    whyBob: 'Perché Bob?',
    history: 'Cronologia',
    openHistoryAria: 'Apri cronologia chat',
    muteSoundAria: 'Disattiva effetti sonori',
    enableSoundAria: 'Attiva effetti sonori',
    soundOnTitle: 'Audio attivo',
    soundOffTitle: 'Audio disattivato',
    newChat: 'Nuova',
    newChatAria: 'Nuova chat',
    signIn: 'Accedi',
    signingIn: 'Accesso…',
    signInAria: 'Accedi con Google',
    openAccountAria: 'Apri account e chat sincronizzate',
    dismissNoticeAria: 'Chiudi avviso',
  },
  landing: {
    headline: 'Ciao! Sono Bob.',
    subtitle: 'Come posso aiutarti?',
    suggestionChips: [
      'Pioverà oggi?',
      'Accorcia questa email',
      'Spiegalo come se avessi dieci anni',
      'Trova il mio bug',
    ],
    watchTrailers: 'Guarda i trailer',
  },
  chat: {
    bobName: 'Bob',
    bobProName: 'Bob Pro',
    loadingChat: 'Caricamento chat…',
    thinking: 'Sto pensando',
    checkingWeb: 'Controllo sul web',
    sources: 'Fonti:',
    copy: 'Copia',
    copied: 'Copiato',
    copyAria: 'Copia risposta',
    regenerate: 'Rigenera',
    regenerateAria: 'Rigenera risposta',
    retry: 'Riprova',
    retryAria: 'Riprova risposta',
    newChatTitle: 'Nuova chat',
    disclaimer:
      'Bob è un’IA e può sbagliare, ma lo perdonerai. Controlla le cose importanti. Bob Pro è Bob con gli occhiali.',
    proEnabledAnnouncement: 'Bob Pro attivato. Occhiali rotondi dorati indossati.',
    proUnlockedAnnouncement: 'Bob Pro sbloccato per 30 giorni. Occhiali rotondi dorati indossati.',
  },
  modeToggle: {
    ariaLabel: 'Modalità di Bob',
    regular: 'NORMALE',
    pro: 'PRO',
    caption: 'Esattamente come Bob. Ma con gli occhiali.',
  },
  composer: {
    placeholderRegular: 'Chiedi qualsiasi cosa a Bob…',
    placeholderPro: 'Chiedi qualsiasi cosa a Bob Pro…',
    messageAria: 'Scrivi a Bob',
    attachAria: 'Allega immagine, PDF o file di testo',
    stop: 'Ferma',
    stopAria: 'Ferma risposta',
    sendAria: 'Invia messaggio',
    removeAttachmentAria: (name) => `Rimuovi ${name}`,
    maxFilesError: (max) => `Massimo ${max} file alla volta.`,
    unsupportedFileError: (name) =>
      `Posso leggere immagini, PDF e file di testo. Salto "${name}".`,
    fileTooLargeError: (name) =>
      `"${name}" supera i 5 GB. Puoi inviare una copia più leggera?`,
    fileReadError: (name) => `Impossibile leggere "${name}". Prova ad allegarlo di nuovo.`,
  },
  drawer: {
    dialogAria: 'Cronologia chat',
    closeBackdropAria: 'Chiudi cronologia chat',
    closeAria: 'Chiudi pannello cronologia',
    title: 'Chat',
    newChat: 'Nuova chat',
    syncingLocal: 'Sincronizzazione chat locali…',
    syncLocalChats: (count) =>
      `Sincronizza ${count} ${count === 1 ? 'chat locale' : 'chat locali'} sull’account`,
    emptyState: 'Nessuna chat salvata. Inizia a parlare con Bob e appariranno qui.',
    renameAria: 'Rinomina chat',
    saveNameAria: 'Salva nome chat',
    cancelRenameAria: 'Annulla rinomina',
    deleteConfirm: 'Eliminare questa chat?',
    delete: 'Elimina',
    cancel: 'Annulla',
    msgSingular: 'msg',
    msgPlural: 'msg',
    renameItemAria: (title) => `Rinomina "${title}"`,
    deleteItemAria: (title) => `Elimina "${title}"`,
    syncedWithFirebase: 'Sincronizzato con Firebase',
    signOutAria: 'Esci',
    signInToSync: 'Accedi con Google per sincronizzare',
    signingIn: 'Accesso…',
    justNow: 'Proprio ora',
    minutesAgo: (m) => `${m}m fa`,
    hoursAgo: (h) => `${h}h fa`,
  },
  proModal: {
    title: 'Sblocca Bob Pro',
    monthlyUnlockFor: (account) => `Sblocco mensile per ${account}`,
    enterAccessCodeHint: 'Inserisci il codice di accesso (valido 1 mese)',
    closeAria: 'Chiudi finestra di sblocco',
    inputLabel: 'Codice di accesso Bob Pro',
    placeholder: 'Inserisci il codice',
    invalidCode: 'Codice non valido. Controlla e riprova.',
    cancel: 'Annulla',
    unlock: 'Sblocca Pro',
  },
  whyBob: {
    backToBob: 'Torna a Bob',
    talkToBob: 'Parla con Bob',
    featurePresentation: 'UN BREVE CORTOMETRAGGIO DI PRESENTAZIONE',
    heroTitle: 'PERCHÉ BOB?',
    heroSubtitle: 'Scorri verso il basso. Non servono quarantasette paragrafi.',
    featureReelLabel: 'Selezione video',
    watchTrailersTitle: 'Guarda i trailer',
    watchTrailersSubtitle: 'Cinque cortometraggi. Premi play su quello che preferisci.',
    storyLabel: 'Storia',
    storyTitle: 'La Storia di Bob',
    storySubtitle: 'Cinque capitoli. Guardali in ordine o salta dove vuoi.',
    realStoryLabel: 'Storia vera',
    realStoryTitle: 'La Vera Storia di Bob',
    realStorySubtitle: 'Il film principale. Un solo video, in grande.',
    reasonsHeader: 'Motivi per scegliere Bob',
    reusedBLabel: 'B RIUTILIZZATA',
    liveSearchUnavailableLabel: 'Quando la ricerca in tempo reale non è disponibile',
    liveSearchUnavailableQuote: 'Nessuna idea — non riesco ancora a vedere i dati in tempo reale. Ecco dove controllare.',
    trailerSections: [
      {
        id: 'letters',
        title: 'TRE LETTERE. DUE, SE RIUSI LA B.',
        caption: 'Abbastanza corto da ricordarlo prima di colazione.',
      },
      {
        id: 'palindrome',
        title: 'AVANTI: BOB. INDIETRO: BOB.',
        caption: 'La simmetria costa meno del branding.',
      },
      {
        id: 'honest',
        title: 'NESSUNA IDEA. FAMMI CONTROLLARE.',
        caption: 'Onestà prima di tutto. Link alle fonti qui sotto.',
      },
      {
        id: 'five',
        title: 'BOB VUOLE CHE TU SIA A CASA PER LE CINQUE.',
        caption: 'Ottieni la risposta. Chiudi il portatile. Esci.',
      },
    ],
    videos: {
      'trailer-1': {
        badge: 'VIDEO 01',
        title: 'Bob: Il Trailer',
        subtitle: 'Tre lettere. Zero fronzoli. Ecco Bob.',
      },
      'trailer-2': {
        badge: 'VIDEO 02',
        title: 'Bob 2: Un’IA Eccellente',
        subtitle: 'Il sequel. Lo stesso Bob, ancora più preciso.',
      },
      'trailer-3': {
        badge: 'VIDEO 03',
        title: 'Bob 3: Cose che Bob Sa Fare',
        subtitle: 'Compiti di ogni giorno, risolti senza drammi.',
      },
      'trailer-4': {
        badge: 'VIDEO 04',
        title: 'Bob 4: Il Torneo delle Risposte',
        subtitle: 'Chiarezza da tabellone. Un solo vincitore: la risposta.',
      },
      'trailer-5': {
        badge: 'VIDEO 05',
        title: 'Bob 5: Cose a Caso',
        subtitle: 'Altre cose che Bob sa gestire al volo.',
      },
      'story-1': {
        badge: 'CAPITOLO 01',
        title: 'La Storia di Bob 1: La Piccola Luce Rossa',
        subtitle: 'Dove un piccolo lampeggio dà inizio a tutto.',
      },
      'story-2': {
        badge: 'CAPITOLO 02',
        title: 'La Storia di Bob 2: Perché?',
        subtitle: 'Una piccola domanda che non vuole stare ferma.',
      },
      'story-3': {
        badge: 'CAPITOLO 03',
        title: 'La Storia di Bob 3: La Scuola per Macchine Sveglie',
        subtitle: 'Lezioni, circuiti e l’arte di restare semplici.',
      },
      'story-4': {
        badge: 'CAPITOLO 04',
        title: 'La Storia di Bob 4: La Zuppa Troppo Salata',
        subtitle: 'Una deviazione in cucina con conseguenze utili.',
      },
      'story-5': {
        badge: 'CAPITOLO 05',
        title: 'La Storia di Bob 5: Il Giorno in cui Bob Diventò un’IA',
        subtitle: 'L’ultimo capitolo prima che iniziasse a risponderti.',
      },
      'real-story-1': {
        badge: 'STORIA VERA',
        title: 'La Vera Storia di Bob',
        subtitle: 'Come è andata davvero, dall’inizio alla fine.',
      },
    },
    reasons: [
      'Risponde già nella prima frase.',
      'Niente preamboli da quarantasette paragrafi.',
      'Non definisce mai la tua domanda "ottima" solo per prendere tempo.',
      'Sa scrivere il suo nome al contrario.',
      'Tre lettere stanno su un post-it.',
      'Zero gomiti. Zero movimenti inutili.',
      'Mette gli occhiali quando le cose si fanno serie.',
      'Stesso Bob. Montatura migliore.',
      'Dice "Nessuna idea" invece di tirare a indovinare.',
      'Non inventa mai un cugino che lavora alla NASA.',
      'Rispetta la tua pausa pranzo.',
      'Legge i PDF senza lamentarsi del font.',
      'Trova il punto e virgola mancante prima che il caffè si raffreddi.',
      'Scrive email che sembrano scritte da un essere umano.',
      'Taglia le email che sembravano scritte da un comitato.',
      'Non inizia con "Certamente!"',
      'Non finisce con "Fammi sapere se hai bisogno di altro!"',
      'Si appisola dopo due minuti, come una sfera normale.',
      'Si sveglia appena tocchi la scrivania.',
      'Non ti chiede mai di fare l’upgrade.',
      'È una sfera rossa con un’opinione netta sulla brevità.',
      'Non sa lavare i piatti, ed è onesto al riguardo.',
      'Controlla il web prima di dire cosa è successo oggi.',
      'Lascia i piccoli link alle fonti così puoi verificare.',
      'Pensa in silenzio senza battere il piede.',
      'Ammette i suoi errori in una sola frase.',
      'Lascia perdere le battute quando l’argomento è serio.',
      'Salva le tue chat esattamente dove le hai lasciate.',
      'Non chiede mai una password per salutarti.',
      'Non ha bisogno di una nebulosa viola alle spalle.',
      'Illumina quel tanto che basta per trovare la tastiera.',
      'Diventa un’elegante biglia nera su richiesta.',
      'Porta zero parole d’ordine aziendali sul tavolo.',
      'Non ha mai detto "sinergia" nemmeno una volta.',
      'Ti spiega la fisica quantistica usando gli snack.',
      'Fa una buona domanda invece di nove.',
      'Sa quando una tabella batte un paragrafo.',
      'Vuole che tu chiuda il portatile alle cinque.',
      'Ti fidi già di un tipo che si chiama Bob.',
      'È SOLO BOB',
    ],
  },
};

const es: SiteTranslations = {
  languageMenuLabel: 'Idioma',
  header: {
    bobHomeAria: 'Inicio de Bob',
    whyBob: '¿Por qué Bob?',
    history: 'Historial',
    openHistoryAria: 'Abrir historial de chats',
    muteSoundAria: 'Silenciar efectos de sonido',
    enableSoundAria: 'Activar efectos de sonido',
    soundOnTitle: 'Sonido activado',
    soundOffTitle: 'Sonido desactivado',
    newChat: 'Nuevo',
    newChatAria: 'Nuevo chat',
    signIn: 'Iniciar sesión',
    signingIn: 'Iniciando sesión…',
    signInAria: 'Iniciar sesión con Google',
    openAccountAria: 'Abrir cuenta y chats sincronizados',
    dismissNoticeAria: 'Cerrar aviso',
  },
  landing: {
    headline: '¡Hola! Soy Bob.',
    subtitle: '¿En qué puedo ayudarte?',
    suggestionChips: [
      '¿Lloverá hoy?',
      'Acorta este correo',
      'Explícalo como si tuviera diez años',
      'Encuentra mi error',
    ],
    watchTrailers: 'Ver los tráileres',
  },
  chat: {
    bobName: 'Bob',
    bobProName: 'Bob Pro',
    loadingChat: 'Cargando chat…',
    thinking: 'Pensando',
    checkingWeb: 'Buscando en la web',
    sources: 'Fuentes:',
    copy: 'Copiar',
    copied: 'Copiado',
    copyAria: 'Copiar respuesta',
    regenerate: 'Regenerar',
    regenerateAria: 'Regenerar respuesta',
    retry: 'Reintentar',
    retryAria: 'Reintentar respuesta',
    newChatTitle: 'Nuevo chat',
    disclaimer:
      'Bob es una IA y puede equivocarse, pero se lo perdonarás. Revisa lo importante. Bob Pro es Bob con gafas.',
    proEnabledAnnouncement: 'Bob Pro activado. Gafas redondas doradas puestas.',
    proUnlockedAnnouncement: 'Bob Pro desbloqueado por 30 días. Gafas redondas doradas puestas.',
  },
  modeToggle: {
    ariaLabel: 'Modo de Bob',
    regular: 'NORMAL',
    pro: 'PRO',
    caption: 'Exactamente como Bob. Pero con gafas.',
  },
  composer: {
    placeholderRegular: 'Pregúntale lo que sea a Bob…',
    placeholderPro: 'Pregúntale lo que sea a Bob Pro…',
    messageAria: 'Escribir a Bob',
    attachAria: 'Adjuntar imagen, PDF o archivo de texto',
    stop: 'Detener',
    stopAria: 'Detener respuesta',
    sendAria: 'Enviar mensaje',
    removeAttachmentAria: (name) => `Quitar ${name}`,
    maxFilesError: (max) => `Hasta ${max} archivos a la vez.`,
    unsupportedFileError: (name) =>
      `Puedo leer imágenes, PDF y archivos de texto. Omitiendo "${name}".`,
    fileTooLargeError: (name) =>
      `"${name}" supera los 5 GB. ¿Puedes enviar una copia más pequeña?`,
    fileReadError: (name) => `No pude leer "${name}". Intenta adjuntarlo de nuevo.`,
  },
  drawer: {
    dialogAria: 'Historial de chats',
    closeBackdropAria: 'Cerrar historial de chats',
    closeAria: 'Cerrar panel de historial',
    title: 'Chats',
    newChat: 'Nuevo chat',
    syncingLocal: 'Sincronizando chats locales…',
    syncLocalChats: (count) =>
      `Sincronizar ${count} ${count === 1 ? 'chat local' : 'chats locales'} con la cuenta`,
    emptyState: 'Aún no hay chats guardados. Empieza a hablar con Bob y aparecerán aquí.',
    renameAria: 'Renombrar chat',
    saveNameAria: 'Guardar nombre del chat',
    cancelRenameAria: 'Cancelar cambio de nombre',
    deleteConfirm: '¿Eliminar este chat?',
    delete: 'Eliminar',
    cancel: 'Cancelar',
    msgSingular: 'msj',
    msgPlural: 'msjs',
    renameItemAria: (title) => `Renombrar "${title}"`,
    deleteItemAria: (title) => `Eliminar "${title}"`,
    syncedWithFirebase: 'Sincronizado con Firebase',
    signOutAria: 'Cerrar sesión',
    signInToSync: 'Inicia sesión con Google para sincronizar',
    signingIn: 'Iniciando sesión…',
    justNow: 'Ahora mismo',
    minutesAgo: (m) => `Hace ${m} min`,
    hoursAgo: (h) => `Hace ${h} h`,
  },
  proModal: {
    title: 'Desbloquear Bob Pro',
    monthlyUnlockFor: (account) => `Desbloqueo mensual para ${account}`,
    enterAccessCodeHint: 'Introduce el código de acceso (válido por 1 mes)',
    closeAria: 'Cerrar diálogo de desbloqueo',
    inputLabel: 'Código de acceso de Bob Pro',
    placeholder: 'Introduce el código',
    invalidCode: 'Código inválido. Revísalo e inténtalo de nuevo.',
    cancel: 'Cancelar',
    unlock: 'Desbloquear Pro',
  },
  whyBob: {
    backToBob: 'Volver a Bob',
    talkToBob: 'Hablar con Bob',
    featurePresentation: 'UN BREVE CORTOMETRAJE DE PRESENTACIÓN',
    heroTitle: '¿POR QUÉ BOB?',
    heroSubtitle: 'Desplázate hacia abajo. No hacen falta cuarenta y siete párrafos.',
    featureReelLabel: 'Selección de videos',
    watchTrailersTitle: 'Ver los tráileres',
    watchTrailersSubtitle: 'Cinco cortos. Dale play al que quieras.',
    storyLabel: 'Historia',
    storyTitle: 'La Historia de Bob',
    storySubtitle: 'Cinco capítulos. Míralos en orden o salta donde quieras.',
    realStoryLabel: 'Historia real',
    realStoryTitle: 'La Verdadera Historia de Bob',
    realStorySubtitle: 'El especial completo. Un solo video, en grande.',
    reasonsHeader: 'Razones para elegir a Bob',
    reusedBLabel: 'B REUTILIZADA',
    liveSearchUnavailableLabel: 'Cuando la búsqueda en vivo no está disponible',
    liveSearchUnavailableQuote: 'Ni idea: todavía no puedo ver datos en vivo. Aquí es donde comprobarlo.',
    trailerSections: [
      {
        id: 'letters',
        title: 'TRES LETRAS. DOS, SI REUTILIZAS LA B.',
        caption: 'Lo bastante corto como para recordarlo antes del desayuno.',
      },
      {
        id: 'palindrome',
        title: 'AL DERECHO: BOB. AL REVÉS: BOB.',
        caption: 'La simetría es más barata que el branding.',
      },
      {
        id: 'honest',
        title: 'NI IDEA. DÉJAME COMPROBARLO.',
        caption: 'Honestidad primero. Enlaces de fuentes debajo.',
      },
      {
        id: 'five',
        title: 'BOB QUIERE QUE LLEGUES A CASA A LAS CINCO.',
        caption: 'Obtén la respuesta. Cierra el portátil. Sal a la calle.',
      },
    ],
    videos: {
      'trailer-1': {
        badge: 'CORTO 01',
        title: 'Bob: El Tráiler',
        subtitle: 'Tres letras. Cero rodeos. Conoce a Bob.',
      },
      'trailer-2': {
        badge: 'CORTO 02',
        title: 'Bob 2: Una IA Excelente',
        subtitle: 'La secuela. El mismo Bob, enfoque más fino.',
      },
      'trailer-3': {
        badge: 'CORTO 03',
        title: 'Bob 3: Cosas que Bob Puede Hacer',
        subtitle: 'Tareas diarias, resueltas sin drama.',
      },
      'trailer-4': {
        badge: 'CORTO 04',
        title: 'Bob 4: El Torneo de Respuestas',
        subtitle: 'Claridad en eliminatorias. Un ganador: la respuesta.',
      },
      'trailer-5': {
        badge: 'CORTO 05',
        title: 'Bob 5: Cosas Aleatorias',
        subtitle: 'Un par de cosas más que Bob resuelve al instante.',
      },
      'story-1': {
        badge: 'CAPÍTULO 01',
        title: 'La Historia de Bob 1: La Pequeña Luz Roja',
        subtitle: 'Donde un pequeño parpadeo lo empieza todo.',
      },
      'story-2': {
        badge: 'CAPÍTULO 02',
        title: 'La Historia de Bob 2: ¿Por qué?',
        subtitle: 'Una pequeña pregunta que se niega a quedarse quieta.',
      },
      'story-3': {
        badge: 'CAPÍTULO 03',
        title: 'La Historia de Bob 3: La Escuela de Máquinas Listas',
        subtitle: 'Lecciones, circuitos y aprender a mantenerlo simple.',
      },
      'story-4': {
        badge: 'CAPÍTULO 04',
        title: 'La Historia de Bob 4: La Sopa Muy Salada',
        subtitle: 'Un desvío por la cocina con consecuencias útiles.',
      },
      'story-5': {
        badge: 'CAPÍTULO 05',
        title: 'La Historia de Bob 5: El Día en que Bob se Convirtió en IA',
        subtitle: 'El último capítulo antes de empezar a responderte.',
      },
      'real-story-1': {
        badge: 'HISTORIA REAL',
        title: 'La Verdadera Historia de Bob',
        subtitle: 'Cómo ocurrió realmente, de principio a fin.',
      },
    },
    reasons: [
      'Responde en la primera frase.',
      'Sin cuarenta y siete párrafos de calentamiento.',
      'Nunca llama "gran pregunta" a tu duda solo para hacer tiempo.',
      'Sabe deletrear su nombre al revés.',
      'Tres letras caben en una nota adhesiva.',
      'Cero codos. Cero movimiento desperdiciado.',
      'Se pone gafas cuando la cosa se pone seria.',
      'El mismo Bob. Mejores monturas.',
      'Dice "Ni idea" en lugar de adivinar disfrazado.',
      'Nunca inventa un primo que trabaja en la NASA.',
      'Respeta tu hora de almuerzo.',
      'Lee PDF sin quejarse de la tipografía.',
      'Detecta el punto y coma que falta antes de que se enfríe tu café.',
      'Escribe correos que suenan como si los enviara una persona.',
      'Recorta correos que sonaban como escritos por un comité.',
      'No empieza con "¡Por supuesto!"',
      'No termina con "¡Avísame si necesitas algo más!"',
      'Le da sueño tras dos minutos, como a cualquier esfera normal.',
      'Se despierta en cuanto tocas el escritorio.',
      'Nunca te pide mejorar tu vibra.',
      'Es una bola roja con una opinión firme sobre la brevedad.',
      'No puede fregar los platos, y es honesto al respecto.',
      'Consulta la web antes de afirmar qué pasó hoy.',
      'Deja los enlaces de fuentes para que puedas comprobarlo.',
      'Piensa en silencio sin dar golpecitos con el pie.',
      'Reconoce sus errores en una sola frase.',
      'Deja los chistes cuando el tema es serio.',
      'Guarda tus chats justo donde los dejaste.',
      'Nunca exige una contraseña para saludar.',
      'No necesita una nebulosa morada detrás.',
      'Brilla lo justo para encontrar el teclado.',
      'Se convierte en una elegante canica negra cuando quieres.',
      'No trae palabras vacías de oficina a la mesa.',
      'Nunca ha dicho "sinergia" ni una sola vez.',
      'Te explicará la física cuántica usando aperitivos.',
      'Hace una buena pregunta en lugar de nueve.',
      'Sabe cuándo una tabla supera a un párrafo.',
      'Quiere que cierres el portátil a las cinco.',
      'Ya confías en un tipo llamado Bob.',
      'ES SOLO BOB',
    ],
  },
};

const zh: SiteTranslations = {
  languageMenuLabel: '语言',
  header: {
    bobHomeAria: 'Bob 主页',
    whyBob: '为什么选 Bob？',
    history: '历史记录',
    openHistoryAria: '打开聊天历史',
    muteSoundAria: '静音音效',
    enableSoundAria: '开启音效',
    soundOnTitle: '音效已开启',
    soundOffTitle: '音效已关闭',
    newChat: '新对话',
    newChatAria: '新对话',
    signIn: '登录',
    signingIn: '登录中…',
    signInAria: '使用 Google 登录',
    openAccountAria: '打开账户和同步的对话',
    dismissNoticeAria: '关闭提示',
  },
  landing: {
    headline: '你好！我是 Bob。',
    subtitle: '我能帮你做些什么？',
    suggestionChips: [
      '今天会下雨吗？',
      '帮我精简这封邮件',
      '用十岁小孩能懂的话解释',
      '帮我找代码里的 Bug',
    ],
    watchTrailers: '观看预告片',
  },
  chat: {
    bobName: 'Bob',
    bobProName: 'Bob Pro',
    loadingChat: '正在加载对话…',
    thinking: '思考中',
    checkingWeb: '正在联网查询',
    sources: '来源：',
    copy: '复制',
    copied: '已复制',
    copyAria: '复制回复',
    regenerate: '重新生成',
    regenerateAria: '重新生成回复',
    retry: '重试',
    retryAria: '重试回复',
    newChatTitle: '新对话',
    disclaimer:
      'Bob 是人工智能，可能会犯错，但你会原谅他的。重要信息请自行核对。Bob Pro 就是戴上眼镜的 Bob。',
    proEnabledAnnouncement: '已开启 Bob Pro。戴上圆框金丝眼镜。',
    proUnlockedAnnouncement: '已解锁 Bob Pro 30 天。戴上圆框金丝眼镜。',
  },
  modeToggle: {
    ariaLabel: 'Bob 模式',
    regular: '标准版',
    pro: 'PRO',
    caption: '还是那个 Bob。只是戴上了眼镜。',
  },
  composer: {
    placeholderRegular: '随便问 Bob 任何问题…',
    placeholderPro: '随便问 Bob Pro 任何问题…',
    messageAria: '给 Bob 发消息',
    attachAria: '添加图片、PDF 或文本文件',
    stop: '停止',
    stopAria: '停止回复',
    sendAria: '发送消息',
    removeAttachmentAria: (name) => `移除 ${name}`,
    maxFilesError: (max) => `一次最多只能上传 ${max} 个文件。`,
    unsupportedFileError: (name) =>
      `我可以读取图片、PDF 和文本文件。已跳过「${name}」。`,
    fileTooLargeError: (name) =>
      `「${name}」超过了 5 GB，能发一个小一点的副本吗？`,
    fileReadError: (name) => `无法读取「${name}」，请重新添加试试。`,
  },
  drawer: {
    dialogAria: '聊天历史',
    closeBackdropAria: '关闭聊天历史',
    closeAria: '关闭历史抽屉',
    title: '对话列表',
    newChat: '新对话',
    syncingLocal: '正在同步本地对话…',
    syncLocalChats: (count) => `将 ${count} 条本地对话同步到账户`,
    emptyState: '还没有保存的对话。开始和 Bob 聊天吧，它们会显示在这里。',
    renameAria: '重命名对话',
    saveNameAria: '保存对话名称',
    cancelRenameAria: '取消重命名',
    deleteConfirm: '删除这段对话？',
    delete: '删除',
    cancel: '取消',
    msgSingular: '条消息',
    msgPlural: '条消息',
    renameItemAria: (title) => `重命名「${title}」`,
    deleteItemAria: (title) => `删除「${title}」`,
    syncedWithFirebase: '已通过 Firebase 同步',
    signOutAria: '退出登录',
    signInToSync: '使用 Google 登录以同步',
    signingIn: '登录中…',
    justNow: '刚刚',
    minutesAgo: (m) => `${m} 分钟前`,
    hoursAgo: (h) => `${h} 小时前`,
  },
  proModal: {
    title: '解锁 Bob Pro',
    monthlyUnlockFor: (account) => `${account} 的月度解锁`,
    enterAccessCodeHint: '输入访问码（有效期 1 个月）',
    closeAria: '关闭解锁弹窗',
    inputLabel: 'Bob Pro 访问码',
    placeholder: '输入解锁码',
    invalidCode: '解锁码无效，请检查后重试。',
    cancel: '取消',
    unlock: '解锁 Pro',
  },
  whyBob: {
    backToBob: '返回 Bob',
    talkToBob: '和 Bob 聊聊',
    featurePresentation: '精彩短片呈现',
    heroTitle: '为什么选 BOB？',
    heroSubtitle: '往下滑。不需要四十七段长篇大论。',
    featureReelLabel: '精选短片',
    watchTrailersTitle: '观看预告片',
    watchTrailersSubtitle: '五部短片，点击任意一部即可播放。',
    storyLabel: '故事',
    storyTitle: 'Bob 的故事',
    storySubtitle: '五个章节，按顺序看或随便挑着看。',
    realStoryLabel: '真实故事',
    realStoryTitle: 'Bob 的真实故事',
    realStorySubtitle: '完整特别篇。独立大片，大屏呈现。',
    reasonsHeader: '选择 Bob 的理由',
    reusedBLabel: '共用的 B',
    liveSearchUnavailableLabel: '当实时搜索不可用时',
    liveSearchUnavailableQuote: '不知道——我还看不到实时数据。你可以去这里查一下。',
    trailerSections: [
      {
        id: 'letters',
        title: '三个字母。如果共用 B，只要两个。',
        caption: '简短到早饭前就能记住。',
      },
      {
        id: 'palindrome',
        title: '正着念：BOB。倒着念：BOB。',
        caption: '对称比品牌营销省钱多了。',
      },
      {
        id: 'honest',
        title: '不知道。让我查一下。',
        caption: '诚实第一。下方附带来源链接。',
      },
      {
        id: 'five',
        title: 'BOB 希望你五点准时下班回家。',
        caption: '拿到答案。合上电脑。出门走走。',
      },
    ],
    videos: {
      'trailer-1': {
        badge: '短片 01',
        title: 'Bob：预告片',
        subtitle: '三个字母，零废话。认识一下 Bob。',
      },
      'trailer-2': {
        badge: '短片 02',
        title: 'Bob 2：出色的 AI',
        subtitle: '续集登场。还是 Bob，更加专注。',
      },
      'trailer-3': {
        badge: '短片 03',
        title: 'Bob 3：Bob 能做的事',
        subtitle: '日常琐事，轻松搞定不拖沓。',
      },
      'trailer-4': {
        badge: '短片 04',
        title: 'Bob 4：答案锦标赛',
        subtitle: '淘汰赛般的清晰。唯一赢家：答案。',
      },
      'trailer-5': {
        badge: '短片 05',
        title: 'Bob 5：随机杂项',
        subtitle: 'Bob 随手就能搞定的更多小事。',
      },
      'story-1': {
        badge: '第 01 章',
        title: 'Bob 的故事 1：小红灯',
        subtitle: '一切都从一次微小的闪烁开始。',
      },
      'story-2': {
        badge: '第 02 章',
        title: 'Bob 的故事 2：为什么？',
        subtitle: '一个闲不住的小问题。',
      },
      'story-3': {
        badge: '第 03 章',
        title: 'Bob 的故事 3：聪明机器学院',
        subtitle: '课程、电路，以及学会保持简单。',
      },
      'story-4': {
        badge: '第 04 章',
        title: 'Bob 的故事 4：太咸的汤',
        subtitle: '一次厨房小插曲，带来意想不到的收获。',
      },
      'story-5': {
        badge: '第 05 章',
        title: 'Bob 的故事 5：Bob 成为 AI 的那天',
        subtitle: '在开始回答你问题之前的最后一章。',
      },
      'real-story-1': {
        badge: '真实故事',
        title: 'Bob 的真实故事',
        subtitle: '从头到尾，事情究竟是如何发生的。',
      },
    },
    reasons: [
      '第一句话就给你答案。',
      '没有四十七段的冗长铺垫。',
      '从不说“好问题”来拖延时间。',
      '能把自己的名字倒着拼出来。',
      '三个字母，一张便利贴就写得下。',
      '没有手肘，没有多余动作。',
      '遇到正经事时他会戴上眼镜。',
      '还是那个 Bob，镜框更帅了。',
      '不知道就直说“不知道”，绝不瞎编。',
      '从不编造一个在 NASA 工作的表哥。',
      '尊重你的午休时间。',
      '读 PDF 从不抱怨字体难看。',
      '在你的咖啡凉掉之前找出漏掉的分号。',
      '写出来的邮件像真人发的。',
      '把像委员会合写的邮件精简掉。',
      '不会用“当然！”开头。',
      '不会用“如有其他需要请随时告诉我！”结尾。',
      '两分钟不动就会犯困，像个正常的球体。',
      '你一敲桌子他立刻醒来。',
      '从不劝你升级套餐。',
      '他是个对简洁很有执念的红球。',
      '他不会洗碗，而且很坦诚。',
      '说今天发生了什么之前，会先上网查证。',
      '会附上来源小链接，方便你核实。',
      '安静思考，不会焦躁地跺脚。',
      '犯了错用一句话干脆承认。',
      '话题严肃时他会收起玩笑。',
      '把你的聊天妥帖保存在原地。',
      '打个招呼从不需要密码。',
      '背后不需要炫酷的紫色星云。',
      '微光刚好够你找到键盘。',
      '需要时能秒变光滑的黑曜石弹珠。',
      '从不往桌上端职场黑话。',
      '这辈子没说过一次“赋能协同”。',
      '能用零食给你讲明白量子物理。',
      '只问一个好问题，而不是九个。',
      '知道什么时候表格比段落更好用。',
      '希望你五点准时合上电脑。',
      '叫 Bob 的人，听起来就挺靠谱。',
      '他就是 BOB',
    ],
  },
};

const ja: SiteTranslations = {
  languageMenuLabel: '言語',
  header: {
    bobHomeAria: 'Bob ホーム',
    whyBob: 'なぜ Bob？',
    history: '履歴',
    openHistoryAria: 'チャット履歴を開く',
    muteSoundAria: '効果音をミュート',
    enableSoundAria: '効果音をオンにする',
    soundOnTitle: 'サウンドオン',
    soundOffTitle: 'サウンドオフ',
    newChat: '新規',
    newChatAria: '新しいチャット',
    signIn: 'ログイン',
    signingIn: 'ログイン中…',
    signInAria: 'Google でログイン',
    openAccountAria: 'アカウントと同期済みチャットを開く',
    dismissNoticeAria: '通知を閉じる',
  },
  landing: {
    headline: 'やあ！僕が Bob。',
    subtitle: '何かお手伝いしましょうか？',
    suggestionChips: [
      '今日は雨が降る？',
      'このメールを短くして',
      '10歳にもわかるように説明して',
      'バグを見つけて',
    ],
    watchTrailers: '予告編を見る',
  },
  chat: {
    bobName: 'Bob',
    bobProName: 'Bob Pro',
    loadingChat: 'チャットを読み込み中…',
    thinking: '考え中',
    checkingWeb: 'ウェブを検索中',
    sources: '出典：',
    copy: 'コピー',
    copied: 'コピー済み',
    copyAria: '返信をコピー',
    regenerate: '再生成',
    regenerateAria: '返信を再生成',
    retry: '再試行',
    retryAria: '返信を再試行',
    newChatTitle: '新しいチャット',
    disclaimer:
      'Bob は AI なので間違えることもありますが、許してあげてください。大切なことは確認を。Bob Pro はメガネをかけた Bob です。',
    proEnabledAnnouncement: 'Bob Pro を有効にしました。丸いゴールドのメガネを装着。',
    proUnlockedAnnouncement: 'Bob Pro を 30 日間ロック解除しました。丸いゴールドのメガネを装着。',
  },
  modeToggle: {
    ariaLabel: 'Bob モード',
    regular: '通常',
    pro: 'PRO',
    caption: '中身は同じ Bob。ただしメガネ付き。',
  },
  composer: {
    placeholderRegular: 'Bob に何でも聞いてみて…',
    placeholderPro: 'Bob Pro に何でも聞いてみて…',
    messageAria: 'Bob にメッセージ',
    attachAria: '画像、PDF、テキストファイルを添付',
    stop: '停止',
    stopAria: '返信を停止',
    sendAria: 'メッセージを送信',
    removeAttachmentAria: (name) => `${name} を削除`,
    maxFilesError: (max) => `一度に添付できるのは ${max} ファイルまでです。`,
    unsupportedFileError: (name) =>
      `画像、PDF、テキストファイルに対応しています。「${name}」はスキップしました。`,
    fileTooLargeError: (name) =>
      `「${name}」は 5 GB を超えています。もう少し小さいファイルにできますか？`,
    fileReadError: (name) => `「${name}」を読み込めませんでした。もう一度添付してみてください。`,
  },
  drawer: {
    dialogAria: 'チャット履歴',
    closeBackdropAria: 'チャット履歴を閉じる',
    closeAria: '履歴ドロワーを閉じる',
    title: 'チャット',
    newChat: '新しいチャット',
    syncingLocal: 'ローカルチャットを同期中…',
    syncLocalChats: (count) => `${count} 件のローカルチャットをアカウントに同期`,
    emptyState: '保存されたチャットはまだありません。Bob と話すとここに表示されます。',
    renameAria: 'チャット名を変更',
    saveNameAria: 'チャット名を保存',
    cancelRenameAria: '名前変更をキャンセル',
    deleteConfirm: 'このチャットを削除しますか？',
    delete: '削除',
    cancel: 'キャンセル',
    msgSingular: '件',
    msgPlural: '件',
    renameItemAria: (title) => `「${title}」の名前を変更`,
    deleteItemAria: (title) => `「${title}」を削除`,
    syncedWithFirebase: 'Firebase と同期済み',
    signOutAria: 'ログアウト',
    signInToSync: 'Google でログインして同期',
    signingIn: 'ログイン中…',
    justNow: 'たった今',
    minutesAgo: (m) => `${m}分前`,
    hoursAgo: (h) => `${h}時間前`,
  },
  proModal: {
    title: 'Bob Pro をロック解除',
    monthlyUnlockFor: (account) => `${account} の月間ロック解除`,
    enterAccessCodeHint: 'アクセスコードを入力（1か月間有効）',
    closeAria: 'ロック解除ダイアログを閉じる',
    inputLabel: 'Bob Pro アクセスコード',
    placeholder: 'ロック解除コードを入力',
    invalidCode: 'コードが無効です。確認してもう一度お試しください。',
    cancel: 'キャンセル',
    unlock: 'Pro を解除',
  },
  whyBob: {
    backToBob: 'Bob に戻る',
    talkToBob: 'Bob と話す',
    featurePresentation: 'ショート・プレゼンテーション',
    heroTitle: 'なぜ BOB？',
    heroSubtitle: '下にスクロールして。47段落もかかりません。',
    featureReelLabel: 'フィーチャーリール',
    watchTrailersTitle: '予告編を見る',
    watchTrailersSubtitle: '5本の短編。好きなものを再生してみてください。',
    storyLabel: 'ストーリー',
    storyTitle: 'Bob の物語',
    storySubtitle: '全5章。順番に見ても、好きなところからでも。',
    realStoryLabel: 'リアルストーリー',
    realStoryTitle: 'Bob の本当の物語',
    realStorySubtitle: '本編特別版。1本だけの特大シアター表示。',
    reasonsHeader: 'Bob を選ぶ理由',
    reusedBLabel: '使い回した B',
    liveSearchUnavailableLabel: 'リアルタイム検索が利用できないとき',
    liveSearchUnavailableQuote: 'わかりません — まだリアルタイムデータを見られません。確認先はこちらです。',
    trailerSections: [
      {
        id: 'letters',
        title: 'たった3文字。Bを使い回せば2文字。',
        caption: '朝ごはんの前に覚えられる短さ。',
      },
      {
        id: 'palindrome',
        title: '前から読んでも BOB。後ろから読んでも BOB。',
        caption: '対称性はブランディングより安上がり。',
      },
      {
        id: 'honest',
        title: 'わかりません。調べてみます。',
        caption: 'まずは正直に。出典リンクはその下に。',
      },
      {
        id: 'five',
        title: 'BOB はあなたに5時までに帰ってほしい。',
        caption: '答えを得たら、ノートPCを閉じて外に出よう。',
      },
    ],
    videos: {
      'trailer-1': {
        badge: '短編 01',
        title: 'Bob：予告編',
        subtitle: '3文字。無駄ゼロ。これが Bob。',
      },
      'trailer-2': {
        badge: '短編 02',
        title: 'Bob 2：優秀な AI',
        subtitle: '続編。同じ Bob、さらに鋭いフォーカス。',
      },
      'trailer-3': {
        badge: '短編 03',
        title: 'Bob 3：Bob にできること',
        subtitle: '毎日のタスクを、大げさにならずにサクッと処理。',
      },
      'trailer-4': {
        badge: '短編 04',
        title: 'Bob 4：アンサートーナメント',
        subtitle: 'トーナメント式の明快さ。勝者はひとつ：答え。',
      },
      'trailer-5': {
        badge: '短編 05',
        title: 'Bob 5：いろいろ詰め合わせ',
        subtitle: 'その場で Bob がこなせるちょっとしたこと。',
      },
      'story-1': {
        badge: '第 01 章',
        title: 'Bob の物語 1：小さな赤い光',
        subtitle: 'ちいさな点滅からすべてが始まった。',
      },
      'story-2': {
        badge: '第 02 章',
        title: 'Bob の物語 2：なぜ？',
        subtitle: 'じっとしていられない、ひとつの小さな疑問。',
      },
      'story-3': {
        badge: '第 03 章',
        title: 'Bob の物語 3：賢い機械の学校',
        subtitle: '授業と回路、そしてシンプルに保つ学び。',
      },
      'story-4': {
        badge: '第 04 章',
        title: 'Bob の物語 4：とてもしょっぱいスープ',
        subtitle: 'キッチンでの寄り道がもたらした意外な収穫。',
      },
      'story-5': {
        badge: '第 05 章',
        title: 'Bob の物語 5：Bob が AI になった日',
        subtitle: 'あなたに答えるようになる直前の最終章。',
      },
      'real-story-1': {
        badge: 'リアルストーリー',
        title: 'Bob の本当の物語',
        subtitle: '最初から最後まで、本当に起きたこと。',
      },
    },
    reasons: [
      '最初のひとことで答えを返す。',
      '47段落の前置きは一切なし。',
      '時間稼ぎに「素晴らしい質問ですね」とは言わない。',
      '自分の名前を逆さから綴れる。',
      '3文字だから付箋に収まる。',
      '肘も無駄な動きもゼロ。',
      '本気を出すときはメガネをかける。',
      '中身は同じ Bob。フレームだけアップグレード。',
      'わからないときは知ったかぶりせず「わからない」と言う。',
      'NASA で働くいとこの話をでっち上げたりしない。',
      'あなたのランチタイムを尊重する。',
      'フォントに文句を言わず PDF を読む。',
      'コーヒーが冷める前に抜けたセミコロンを見つける。',
      '人間が書いたような自然なメールを書く。',
      '委員会が書いたような長いメールを短く削る。',
      '「もちろんです！」で書き始めない。',
      '「他にお手伝いできることがあればお知らせください！」で締めない。',
      '2分放置すると普通の球体みたいに眠くなる。',
      '机をタップした瞬間に目を覚ます。',
      'アップグレードを迫ったりしない。',
      '簡潔さに強いこだわりを持つ赤いボール。',
      '皿洗いはできないし、それを正直に認める。',
      '今日起きたことを語る前にウェブを確認する。',
      'ファクトチェックできるように出典リンクを残す。',
      '足を鳴らさず静かに考える。',
      '間違いは一文でスパッと認める。',
      '深刻な話題のときはジョークを引っ込める。',
      'チャットをそのままの場所に保存してくれる。',
      '挨拶するのにパスワードを求めない。',
      '背後に紫の星雲なんて必要ない。',
      'キーボードが見えるくらいにやさしく光る。',
      'リクエストに応じて洗練された黒いビー玉になる。',
      'ビジネス用語を持ち込まない。',
      '「シナジー」なんて一度も言ったことがない。',
      '量子物理学をおやつに例えて説明してくれる。',
      '9個ではなく、良い質問を1つだけ返す。',
      '段落より表の方がわかりやすい時を知っている。',
      '5時にはノートPCを閉じてほしいと思っている。',
      'Bob って名前のやつは、なんだかもう信頼できる。',
      'ただの BOB',
    ],
  },
};

export const TRANSLATIONS: Record<SiteLanguage, SiteTranslations> = {
  en,
  fr,
  it,
  es,
  zh,
  ja,
};

export function getTranslations(lang: SiteLanguage): SiteTranslations {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}

const DATE_LOCALES: Record<SiteLanguage, string> = {
  en: 'en-US',
  fr: 'fr-FR',
  it: 'it-IT',
  es: 'es-ES',
  zh: 'zh-CN',
  ja: 'ja-JP',
};

export function formatRelativeTime(ts: number, lang: SiteLanguage): string {
  const t = getTranslations(lang).drawer;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return t.justNow;
  if (diffSec < 3600) return t.minutesAgo(Math.floor(diffSec / 60));
  if (diffSec < 86400) return t.hoursAgo(Math.floor(diffSec / 3600));
  return new Date(ts).toLocaleDateString(DATE_LOCALES[lang], {
    month: 'short',
    day: 'numeric',
  });
}
