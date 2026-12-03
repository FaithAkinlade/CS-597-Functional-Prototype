/**
 * CHIP translation dictionary.
 * Each language uses the same keys so the interface can switch languages.
 * Add new keys to English and each supported language. Missing translations
 * fall back to English. Keep keys unchanged when editing translated wording.
 * Exposed on window so translation-manager.js can read it on every page.
 */
window.CHIP_TRANSLATIONS = {
  // English (default and fallback)
  en: {
    welcome: 'Welcome to CHIP!',
    assistantGreeting: 'How can I help you today?',
    chatPlaceholder: 'Ask CHIP a question...',
    home: 'Home',
    onboarding: 'Getting Started',
    studySpaces: 'Study Spaces',
    schedule: 'Schedule',
    directions: 'Directions',
    freeTime: 'Free Time',
    favorites: 'Favorites',
    language: 'Language',
    search: 'Search',
    save: 'Save',
    cancel: 'Cancel',
    back: 'Back',
    next: 'Next',
    checklist: 'Checklist',
    send: 'Send'
  },
  // Spanish
  es: {
    welcome: '¡Bienvenido a CHIP!',
    assistantGreeting: '¿Cómo puedo ayudarte hoy?',
    chatPlaceholder: 'Hazle una pregunta a CHIP...',
    home: 'Inicio',
    onboarding: 'Primeros pasos',
    studySpaces: 'Espacios de estudio',
    schedule: 'Horario',
    directions: 'Cómo llegar',
    freeTime: 'Tiempo libre',
    favorites: 'Favoritos',
    language: 'Idioma',
    search: 'Buscar',
    save: 'Guardar',
    cancel: 'Cancelar',
    back: 'Atrás',
    next: 'Siguiente',
    checklist: 'Lista de tareas',
    send: 'Enviar'
  },
  // French
  fr: {
    welcome: 'Bienvenue sur CHIP !',
    assistantGreeting: 'Comment puis-je vous aider aujourd’hui ?',
    chatPlaceholder: 'Posez une question à CHIP...',
    home: 'Accueil',
    onboarding: 'Premiers pas',
    studySpaces: 'Espaces d’étude',
    schedule: 'Emploi du temps',
    directions: 'Itinéraires',
    freeTime: 'Temps libre',
    favorites: 'Favoris',
    language: 'Langue',
    search: 'Rechercher',
    save: 'Enregistrer',
    cancel: 'Annuler',
    back: 'Retour',
    next: 'Suivant',
    checklist: 'Liste de tâches',
    send: 'Envoyer'
  },
  // Simplified Chinese
  'zh-CN': {
    welcome: '欢迎使用 CHIP！',
    assistantGreeting: '今天我能为您提供什么帮助？',
    chatPlaceholder: '向 CHIP 提问...',
    home: '首页',
    onboarding: '入门指南',
    studySpaces: '学习空间',
    schedule: '日程安排',
    directions: '路线导航',
    freeTime: '休闲时间',
    favorites: '收藏',
    language: '语言',
    search: '搜索',
    save: '保存',
    cancel: '取消',
    back: '返回',
    next: '下一步',
    checklist: '任务清单',
    send: '发送'
  },
  // Hindi
  hi: {
    welcome: 'CHIP में आपका स्वागत है!',
    assistantGreeting: 'आज मैं आपकी कैसे मदद कर सकता हूँ?',
    chatPlaceholder: 'CHIP से सवाल पूछें...',
    home: 'होम',
    onboarding: 'शुरुआत करें',
    studySpaces: 'अध्ययन स्थल',
    schedule: 'समय-सारणी',
    directions: 'दिशा-निर्देश',
    freeTime: 'खाली समय',
    favorites: 'पसंदीदा',
    language: 'भाषा',
    search: 'खोजें',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    back: 'वापस',
    next: 'आगे',
    checklist: 'कार्य सूची',
    send: 'भेजें'
  }
};
