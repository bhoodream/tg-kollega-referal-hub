import type {
  FeedbackSide,
  MemberRole,
  OpportunityStatus,
  ReferralRequestStatus,
  SearchStatus,
} from '../../../src/lib/types'

export const DEMO_USER_TELEGRAM_ID = 900_000_001

export type DemoMemberSeed = {
  demoKey: string
  telegramId: number
  displayName: string
  username?: string
  role: MemberRole
}

export type DemoProfileSeed = {
  memberDemoKey: string
  headline: string
  roleSlug?: string
  gradeSlug?: string
  skillNames?: string[]
  experienceYears?: number
  searchStatus?: SearchStatus
  isAnonymous?: boolean
}

export type DemoProfilePatchSeed = {
  memberDemoKey: string
  skillNames?: string[]
  searchStatus?: SearchStatus
  isAnonymous?: boolean
}

export type DemoOpportunitySeed = {
  demoKey: string
  referrerDemoKey: string
  title: string
  companyName: string
  roleSlug?: string
  gradeSlug?: string
  locationSlug?: string
  workFormatSlug?: string
  skillNames?: string[]
  status: OpportunityStatus
  referralBonus?: string
  interviewNotes?: string
  vacancyUrl?: string
  matchExistingTitle?: boolean
}

export type DemoRequestSeed = {
  demoKey: string
  opportunityDemoKey: string
  candidateDemoKey: string
  status: ReferralRequestStatus
  message?: string
}

export type DemoFeedbackSeed = {
  demoKey: string
  requestDemoKey: string
  authorDemoKey: string
  authorSide: FeedbackSide
  rating: number
  text: string
  wouldRecommend: boolean
}

export type DemoHubManifest = {
  members: DemoMemberSeed[]
  profiles: DemoProfileSeed[]
  profilePatches: DemoProfilePatchSeed[]
  opportunities: DemoOpportunitySeed[]
  requests: DemoRequestSeed[]
  feedback: DemoFeedbackSeed[]
  skills: string[]
}

export const DEMO_HUB_MANIFEST: DemoHubManifest = {
  skills: ['React', 'TypeScript', 'Go', 'Kubernetes'],

  members: [
    {
      demoKey: 'demo-user',
      telegramId: DEMO_USER_TELEGRAM_ID,
      displayName: 'Демо Тестов',
      username: 'demo_tr',
      role: 'both',
    },
    {
      demoKey: 'anna-referrer',
      telegramId: 900_000_002,
      displayName: 'Анна Реферова',
      username: 'anna_ref',
      role: 'referrer',
    },
    {
      demoKey: 'igor-referrer',
      telegramId: 900_000_003,
      displayName: 'Игорь Реферер',
      username: 'igor_ref',
      role: 'referrer',
    },
    {
      demoKey: 'maria-candidate',
      telegramId: 900_000_004,
      displayName: 'Мария Соискатель',
      username: 'maria_cand',
      role: 'candidate',
    },
    {
      demoKey: 'petr-candidate',
      telegramId: 900_000_005,
      displayName: 'Пётр Кандидат',
      username: 'petr_cand',
      role: 'candidate',
    },
    {
      demoKey: 'olga-dual',
      telegramId: 900_000_006,
      displayName: 'Ольга Дуал',
      username: 'olga_dual',
      role: 'both',
    },
    {
      demoKey: 'elena-candidate',
      telegramId: 900_000_007,
      displayName: 'Елена Соискатель',
      username: 'elena_cand',
      role: 'candidate',
    },
    {
      demoKey: 'dmitry-candidate',
      telegramId: 900_000_008,
      displayName: 'Дмитрий Кандидат',
      username: 'dmitry_cand',
      role: 'candidate',
    },
  ],

  profilePatches: [],

  profiles: [
    {
      memberDemoKey: 'demo-user',
      headline: 'Системный аналитик / реферер',
      roleSlug: 'system-analyst',
      gradeSlug: 'lead',
      skillNames: ['Next.js', 'React', 'TypeScript'],
      experienceYears: 7,
      searchStatus: 'active',
      isAnonymous: false,
    },
    {
      memberDemoKey: 'maria-candidate',
      headline: 'Middle Frontend, 4 года опыта',
      roleSlug: 'frontend',
      gradeSlug: 'middle',
      skillNames: ['Next.js', 'React'],
      experienceYears: 4,
      searchStatus: 'active',
    },
    {
      memberDemoKey: 'petr-candidate',
      headline: 'Senior Backend, опыт в финтехе',
      roleSlug: 'backend',
      gradeSlug: 'senior',
      skillNames: ['TypeScript'],
      experienceYears: 8,
      searchStatus: 'passive',
      isAnonymous: true,
    },
    {
      memberDemoKey: 'olga-dual',
      headline: 'Fullstack с уклоном в продукт',
      roleSlug: 'fullstack',
      gradeSlug: 'middle',
      skillNames: ['TypeScript', 'React'],
      experienceYears: 5,
      searchStatus: 'active',
    },
    {
      memberDemoKey: 'elena-candidate',
      headline: 'QA automation engineer',
      roleSlug: 'qa',
      gradeSlug: 'middle',
      skillNames: ['TypeScript'],
      experienceYears: 3,
      searchStatus: 'active',
    },
    {
      memberDemoKey: 'dmitry-candidate',
      headline: 'DevOps / SRE',
      roleSlug: 'devops',
      gradeSlug: 'senior',
      skillNames: ['Kubernetes'],
      experienceYears: 6,
      searchStatus: 'active',
    },
  ],

  opportunities: [
    {
      demoKey: 'own-system-analyst',
      referrerDemoKey: 'demo-user',
      title: 'Лид системной аналитики',
      companyName: 'Сбер',
      roleSlug: 'system-analyst',
      gradeSlug: 'lead',
      locationSlug: 'rf',
      workFormatSlug: 'hybrid',
      skillNames: ['Системное мышление', 'Яндекс Трекер'],
      status: 'published',
      matchExistingTitle: true,
      referralBonus: 'до 150 000 ₽',
      interviewNotes: 'Собеседование: системный дизайн + кейс по интеграциям.',
      vacancyUrl: 'https://example.com/jobs/system-analyst-lead',
    },
    {
      demoKey: 'own-product-analyst',
      referrerDemoKey: 'demo-user',
      title: 'Product Analyst',
      companyName: 'Альфа Банк',
      roleSlug: 'business-analyst',
      gradeSlug: 'middle',
      locationSlug: 'rf',
      workFormatSlug: 'remote',
      skillNames: ['TypeScript'],
      status: 'draft',
      interviewNotes: 'Черновик: уточнить требования с HR.',
      vacancyUrl: 'https://example.com/jobs/product-analyst-draft',
    },
    {
      demoKey: 'own-archived',
      referrerDemoKey: 'demo-user',
      title: 'Архивная позиция',
      companyName: 'Сбер',
      roleSlug: 'project-manager',
      gradeSlug: 'senior',
      locationSlug: 'rf',
      workFormatSlug: 'office',
      skillNames: ['Системное мышление'],
      status: 'archived',
      vacancyUrl: 'https://example.com/jobs/archived-pm',
    },
    {
      demoKey: 'own-deletable',
      referrerDemoKey: 'demo-user',
      title: 'Вакансия без заявок (можно удалить)',
      companyName: 'Альфа Банк',
      roleSlug: 'frontend',
      gradeSlug: 'junior',
      locationSlug: 'rf',
      workFormatSlug: 'remote',
      skillNames: ['Next.js', 'React'],
      status: 'published',
      referralBonus: '50 000 ₽',
      vacancyUrl: 'https://example.com/jobs/junior-frontend',
    },
    {
      demoKey: 'anna-senior-frontend',
      referrerDemoKey: 'anna-referrer',
      title: 'Senior Frontend',
      companyName: 'Альфа Банк',
      roleSlug: 'frontend',
      gradeSlug: 'senior',
      locationSlug: 'rf',
      workFormatSlug: 'hybrid',
      skillNames: ['Next.js', 'React'],
      status: 'published',
      referralBonus: '100 000 ₽',
      vacancyUrl: 'https://example.com/jobs/senior-frontend',
    },
    {
      demoKey: 'anna-fullstack-middle',
      referrerDemoKey: 'anna-referrer',
      title: 'Fullstack Middle',
      companyName: 'Сбер',
      roleSlug: 'fullstack',
      gradeSlug: 'middle',
      locationSlug: 'rf',
      workFormatSlug: 'remote',
      skillNames: ['TypeScript', 'React'],
      status: 'published',
    },
    {
      demoKey: 'anna-qa-lead',
      referrerDemoKey: 'anna-referrer',
      title: 'QA Lead',
      companyName: 'Сбер',
      roleSlug: 'qa',
      gradeSlug: 'lead',
      locationSlug: 'rf',
      workFormatSlug: 'office',
      status: 'published',
    },
    {
      demoKey: 'igor-backend-go',
      referrerDemoKey: 'igor-referrer',
      title: 'Backend Go',
      companyName: 'Альфа Банк',
      roleSlug: 'backend',
      gradeSlug: 'senior',
      locationSlug: 'global',
      workFormatSlug: 'hybrid',
      skillNames: ['Go'],
      status: 'published',
    },
    {
      demoKey: 'igor-platform-engineer',
      referrerDemoKey: 'igor-referrer',
      title: 'Platform Engineer',
      companyName: 'Сбер',
      roleSlug: 'devops',
      gradeSlug: 'senior',
      locationSlug: 'global',
      workFormatSlug: 'remote',
      status: 'published',
    },
    {
      demoKey: 'olga-devops-engineer',
      referrerDemoKey: 'olga-dual',
      title: 'DevOps Engineer',
      companyName: 'Сбер',
      roleSlug: 'devops',
      gradeSlug: 'senior',
      locationSlug: 'rf',
      workFormatSlug: 'remote',
      skillNames: ['Kubernetes'],
      status: 'published',
    },
  ],

  requests: [
    {
      demoKey: 'req-out-new',
      opportunityDemoKey: 'anna-senior-frontend',
      candidateDemoKey: 'demo-user',
      status: 'new',
      message: 'Интересна позиция, готов к собеседованию.',
    },
    {
      demoKey: 'req-out-seen',
      opportunityDemoKey: 'anna-fullstack-middle',
      candidateDemoKey: 'demo-user',
      status: 'seen',
      message: 'Есть опыт fullstack, хочу реферал.',
    },
    {
      demoKey: 'req-out-referred',
      opportunityDemoKey: 'igor-backend-go',
      candidateDemoKey: 'demo-user',
      status: 'referred',
      message: 'Готов пройти собеседование на Go-позицию.',
    },
    {
      demoKey: 'req-out-withdrawn',
      opportunityDemoKey: 'anna-qa-lead',
      candidateDemoKey: 'demo-user',
      status: 'withdrawn',
      message: 'Передумал по QA, отзываю заявку.',
    },
    {
      demoKey: 'req-out-rejected',
      opportunityDemoKey: 'olga-devops-engineer',
      candidateDemoKey: 'demo-user',
      status: 'rejected',
      message: 'Хочу попробовать DevOps.',
    },
    {
      demoKey: 'req-out-completed',
      opportunityDemoKey: 'igor-platform-engineer',
      candidateDemoKey: 'demo-user',
      status: 'completed',
      message: 'Спасибо за реферал!',
    },
    {
      demoKey: 'req-in-new',
      opportunityDemoKey: 'own-system-analyst',
      candidateDemoKey: 'maria-candidate',
      status: 'new',
      message: 'Хочу реферал на системную аналитику.',
    },
    {
      demoKey: 'req-in-seen',
      opportunityDemoKey: 'own-system-analyst',
      candidateDemoKey: 'petr-candidate',
      status: 'seen',
      message: 'Готов обсудить детали позиции.',
    },
    {
      demoKey: 'req-in-referred',
      opportunityDemoKey: 'own-system-analyst',
      candidateDemoKey: 'olga-dual',
      status: 'referred',
      message: 'Реферал отправлен, жду фидбек.',
    },
    {
      demoKey: 'req-in-rejected',
      opportunityDemoKey: 'own-system-analyst',
      candidateDemoKey: 'elena-candidate',
      status: 'rejected',
      message: 'Интересна роль, но не подошёл по опыту.',
    },
    {
      demoKey: 'req-in-completed',
      opportunityDemoKey: 'own-system-analyst',
      candidateDemoKey: 'dmitry-candidate',
      status: 'completed',
      message: 'Прошёл собеседование, спасибо!',
    },
  ],

  feedback: [
    {
      demoKey: 'fb-out-candidate',
      requestDemoKey: 'req-out-completed',
      authorDemoKey: 'demo-user',
      authorSide: 'candidate',
      rating: 5,
      text: 'Игорь быстро откликнулся и дал полезные советы перед собесом.',
      wouldRecommend: true,
    },
    {
      demoKey: 'fb-out-referrer',
      requestDemoKey: 'req-out-completed',
      authorDemoKey: 'igor-referrer',
      authorSide: 'referrer',
      rating: 5,
      text: 'Демо отлично подготовился, рекомендую другим реферерам.',
      wouldRecommend: true,
    },
    {
      demoKey: 'fb-in-referrer',
      requestDemoKey: 'req-in-completed',
      authorDemoKey: 'demo-user',
      authorSide: 'referrer',
      rating: 4,
      text: 'Дмитрий сильный кандидат, коммуникация на высоте.',
      wouldRecommend: true,
    },
  ],
}
