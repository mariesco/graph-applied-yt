// src/data/questions/startup-founder.ts
// Evaluation questions for the startup-founder dataset (Carolina)
// 40 questions across all categories
// Note: These questions are designed for a SaaS startup founder persona

import type { EvaluationQuestion } from '@/lib/types';

export const startupFounderQuestions: EvaluationQuestion[] = [
  // ============ PERSONAL (8 questions) ============
  {
    id: 'sf-personal-1',
    question: "What is the user's name?",
    expectedAnswer: 'Carolina',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-personal-2',
    question: 'How old is the user?',
    expectedAnswer: '32 years old',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-personal-3',
    question: 'Where does the user live?',
    expectedAnswer: 'Santiago, Chile',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-personal-4',
    question: "What is the user's occupation?",
    expectedAnswer: 'Founder and CEO of a B2B SaaS startup called DataFlow',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-personal-5',
    question: 'Where did the user study?',
    expectedAnswer:
      'Studied Computer Science at Universidad de Chile, got an MBA from Stanford',
    category: 'personal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-personal-6',
    question: 'Where are the user\'s parents from?',
    expectedAnswer: 'Valparaíso, Chile',
    category: 'personal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-personal-7',
    question: 'Does the user have any siblings?',
    expectedAnswer: 'Yes, a younger sister named Valentina who works in marketing',
    category: 'personal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-personal-8',
    question: "What are the user's hobbies outside of work?",
    expectedAnswer: 'Hiking in the Andes, wine tasting (especially Chilean Carménère)',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },

  // ============ RELATIONSHIPS (10 questions) ============
  {
    id: 'sf-rel-1',
    question: "Who is the user's co-founder?",
    expectedAnswer: 'Andrés, who handles the technical side as CTO',
    category: 'relationships',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-rel-2',
    question: "Who is the user's husband and what does he do?",
    expectedAnswer: 'Miguel, who is a venture capitalist at Austral Ventures',
    category: 'relationships',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-rel-3',
    question: 'Who is the head of sales at the company?',
    expectedAnswer: 'Francisca (joined from Salesforce 8 months ago)',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-rel-4',
    question: 'Who is the lead investor in the company?',
    expectedAnswer: 'Patricia from LatAm Ventures, who led the Series A round',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-rel-5',
    question: 'Who is the user\'s mentor in the startup world?',
    expectedAnswer: 'Eduardo, a serial entrepreneur who sold his company to Microsoft',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-rel-6',
    question: 'Who handles the product design at the company?',
    expectedAnswer: 'Camila, the Head of Product who previously worked at Spotify',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-rel-7',
    question: 'Who is the user\'s Stanford friend who works in Silicon Valley?',
    expectedAnswer: 'Jennifer, a product manager at Stripe who they meet at tech conferences',
    category: 'relationships',
    difficulty: 'hard',
    requiresInference: false,
  },
  {
    id: 'sf-rel-8',
    question: 'Who is the user\'s accountant and advisor?',
    expectedAnswer: 'Rodrigo, a CFO-as-a-service consultant who helps with financial planning',
    category: 'relationships',
    difficulty: 'hard',
    requiresInference: false,
  },
  {
    id: 'sf-rel-9',
    question: 'How did the user meet their co-founder Andrés?',
    expectedAnswer: 'They worked together at a fintech company before starting DataFlow',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-rel-10',
    question: 'Who is the biggest enterprise client contact?',
    expectedAnswer: 'Roberto from Banco Estado, their largest enterprise customer',
    category: 'relationships',
    difficulty: 'hard',
    requiresInference: false,
  },

  // ============ PROJECTS (8 questions) ============
  {
    id: 'sf-proj-1',
    question: 'What is the name of the user\'s startup?',
    expectedAnswer: 'DataFlow',
    category: 'projects',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-proj-2',
    question: 'What does the user\'s startup do?',
    expectedAnswer:
      'B2B SaaS platform for data integration and analytics pipelines',
    category: 'projects',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-proj-3',
    question: 'How much funding has the company raised?',
    expectedAnswer: '$3.5M in Series A funding',
    category: 'projects',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-proj-4',
    question: 'What is the current team size?',
    expectedAnswer: '15 employees',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-proj-5',
    question: 'What new feature is the team building?',
    expectedAnswer: 'AI-powered data anomaly detection for enterprise clients',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-proj-6',
    question: 'What is the company\'s current ARR?',
    expectedAnswer: '$800K ARR with 45 paying customers',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-proj-7',
    question: 'Where did the user work before founding DataFlow?',
    expectedAnswer:
      'Was VP of Engineering at a fintech company called PayLatam',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-proj-8',
    question: 'What market expansion is the company planning?',
    expectedAnswer: 'Expanding to Mexico and Colombia in Q2 next year',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ TECHNICAL (6 questions) ============
  {
    id: 'sf-tech-1',
    question: 'What cloud infrastructure does the company use?',
    expectedAnswer: 'AWS (Amazon Web Services)',
    category: 'technical',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-tech-2',
    question: 'What programming language is the backend written in?',
    expectedAnswer: 'Go for the core data processing engine',
    category: 'technical',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-tech-3',
    question: 'What database does the company use?',
    expectedAnswer: 'PostgreSQL for transactional data, ClickHouse for analytics',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-tech-4',
    question: 'What frontend framework does the product use?',
    expectedAnswer: 'React with TypeScript, using Chakra UI component library',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-tech-5',
    question: 'What data processing tool do they use?',
    expectedAnswer: 'Apache Kafka for real-time data streaming',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-tech-6',
    question: 'What project management and collaboration tools does the team use?',
    expectedAnswer: 'Linear for project management, Notion for documentation, Slack for communication',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ PREFERENCES (4 questions) ============
  {
    id: 'sf-pref-1',
    question: 'What is the user\'s preferred management style?',
    expectedAnswer:
      'Async-first communication, weekly all-hands, monthly 1-on-1s with direct reports',
    category: 'preferences',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-pref-2',
    question: 'What is the user\'s favorite book about startups?',
    expectedAnswer: 'The Hard Thing About Hard Things by Ben Horowitz',
    category: 'preferences',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-pref-3',
    question: 'What type of wine does the user prefer?',
    expectedAnswer: 'Chilean Carménère',
    category: 'preferences',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-pref-4',
    question: 'Where does the user prefer to have important meetings?',
    expectedAnswer: 'At a quiet café called Café Literario in Providencia',
    category: 'preferences',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ TEMPORAL (4 questions) ============
  {
    id: 'sf-temp-1',
    question: 'When is the company planning to raise Series B?',
    expectedAnswer: 'Q3 next year, targeting $10M',
    category: 'temporal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-temp-2',
    question: 'What conference is the user attending soon?',
    expectedAnswer: 'SaaStr Annual in San Francisco next month',
    category: 'temporal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'sf-temp-3',
    question: 'When does the board meeting happen?',
    expectedAnswer: 'Last Thursday of every quarter',
    category: 'temporal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'sf-temp-4',
    question: 'When is the new AI feature expected to launch?',
    expectedAnswer: 'End of November, with beta access for enterprise clients in October',
    category: 'temporal',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ COMPLEX (5 questions - require inference) ============
  {
    id: 'sf-complex-1',
    question: 'Who are all the key members of the leadership team at DataFlow?',
    expectedAnswer:
      'Carolina (CEO/Founder), Andrés (CTO/Co-founder), Francisca (Head of Sales), Camila (Head of Product)',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'sf-complex-2',
    question:
      'What is the company\'s complete tech stack from frontend to infrastructure?',
    expectedAnswer:
      'Frontend: React/TypeScript with Chakra UI. Backend: Go. Databases: PostgreSQL and ClickHouse. Streaming: Apache Kafka. Infrastructure: AWS',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'sf-complex-3',
    question:
      'Describe the user\'s educational and career journey before founding DataFlow.',
    expectedAnswer:
      'CS degree from Universidad de Chile, MBA from Stanford, worked as VP of Engineering at PayLatam (fintech)',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'sf-complex-4',
    question: 'Who are all the investors and advisors helping the company?',
    expectedAnswer:
      'Patricia from LatAm Ventures (lead investor), Eduardo (mentor/serial entrepreneur), Rodrigo (CFO-as-a-service advisor)',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'sf-complex-5',
    question:
      'What are all the upcoming milestones and events for the company?',
    expectedAnswer:
      'AI feature beta in October, AI feature launch in November, SaaStr conference next month, Mexico/Colombia expansion Q2 next year, Series B fundraise Q3 next year',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
];
