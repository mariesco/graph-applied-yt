// src/data/questions/content-creator.ts
// Evaluation questions for the content-creator dataset (Martín)
// 40 questions across all categories

import type { EvaluationQuestion } from '@/lib/types';

export const contentCreatorQuestions: EvaluationQuestion[] = [
  // ============ PERSONAL (8 questions) ============
  {
    id: 'cc-personal-1',
    question: "What is the user's name?",
    expectedAnswer: 'Martín',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-personal-2',
    question: 'How old is the user?',
    expectedAnswer: '28 years old',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-personal-3',
    question: 'Where does the user live?',
    expectedAnswer: 'Buenos Aires, Argentina',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-personal-4',
    question: "What is the user's occupation?",
    expectedAnswer:
      'Tech content creator / YouTuber who runs a YouTube channel called CodeWithMartin',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-personal-5',
    question: 'Where did the user study?',
    expectedAnswer:
      'Universidad de Buenos Aires (studied Computer Engineering but dropped out in 4th year)',
    category: 'personal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-personal-6',
    question: 'Where do the user\'s parents live?',
    expectedAnswer: 'Mendoza',
    category: 'personal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-personal-7',
    question: "What are the user's parents' occupations?",
    expectedAnswer: 'Dad is a doctor, mom is a teacher',
    category: 'personal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-personal-8',
    question: 'What hobby does the user have besides coding?',
    expectedAnswer: 'Playing guitar (has been playing for 10 years)',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },

  // ============ RELATIONSHIPS (10 questions) ============
  {
    id: 'cc-rel-1',
    question: "Who is the user's best friend and where does he work?",
    expectedAnswer: 'Carlos, who works at MercadoLibre',
    category: 'relationships',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-rel-2',
    question: "Who is the user's girlfriend and where does she work?",
    expectedAnswer: 'Ana, who is a UX designer at Globant',
    category: 'relationships',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-rel-3',
    question: 'Who edits the user\'s videos?',
    expectedAnswer: 'Lucas (has been editing for about 18 months)',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-rel-4',
    question: 'Who is Sofia and what is her role?',
    expectedAnswer:
      "Sofia is the user's partner on DevMetrics who handles design and marketing",
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-rel-5',
    question: "Who is the user's younger brother and what is he studying?",
    expectedAnswer: 'Diego, who is 22 and studying computer science',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-rel-6',
    question: "Who is the user's tech mentor?",
    expectedAnswer: 'Roberto, a senior architect at Google',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-rel-7',
    question: 'Who are the members of the mastermind group the user joined?',
    expectedAnswer:
      'Fernando (does finance content) and Lucia (does design content)',
    category: 'relationships',
    difficulty: 'hard',
    requiresInference: false,
  },
  {
    id: 'cc-rel-8',
    question: 'Who is James and how did the user meet him?',
    expectedAnswer:
      'James is a creator from the UK that the user met at VidCon last year. They have a collaboration video planned.',
    category: 'relationships',
    difficulty: 'hard',
    requiresInference: false,
  },
  {
    id: 'cc-rel-9',
    question: 'How did the user meet their girlfriend Ana?',
    expectedAnswer: 'At a tech conference 2 years ago',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-rel-10',
    question: 'How does the user know Carlos?',
    expectedAnswer: "They've been friends since university",
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ PROJECTS (8 questions) ============
  {
    id: 'cc-proj-1',
    question: 'What is the name of the user\'s YouTube channel?',
    expectedAnswer: 'CodeWithMartin',
    category: 'projects',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-proj-2',
    question: 'How many subscribers does the user have on YouTube?',
    expectedAnswer: 'About 150,000 subscribers',
    category: 'projects',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-proj-3',
    question: 'What SaaS product is the user building?',
    expectedAnswer:
      'DevMetrics - a tool that helps developers track their coding habits',
    category: 'projects',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-proj-4',
    question: 'What is the tech stack for DevMetrics?',
    expectedAnswer: 'Next.js, PostgreSQL, deployed on Vercel',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-proj-5',
    question: 'What video series is the user currently working on?',
    expectedAnswer: 'A 5-part series about building AI agents',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-proj-6',
    question: 'What company does the user have a sponsorship deal with?',
    expectedAnswer: 'DigitalOcean (for 2 years)',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-proj-7',
    question: 'Where did the user work before doing YouTube?',
    expectedAnswer:
      'TechFlow (worked as a frontend developer for 3 years)',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-proj-8',
    question:
      'What course is the user thinking about creating?',
    expectedAnswer:
      'A paid course on Udemy about building AI applications with Next.js',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ TECHNICAL (6 questions) ============
  {
    id: 'cc-tech-1',
    question: 'What programming languages does the user primarily use?',
    expectedAnswer:
      'TypeScript for web development, Python for AI-related work',
    category: 'technical',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-tech-2',
    question: "What is the user's favorite programming language?",
    expectedAnswer: 'TypeScript',
    category: 'technical',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-tech-3',
    question: 'What code editor does the user use?',
    expectedAnswer: 'VS Code with the Catppuccin theme',
    category: 'technical',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-tech-4',
    question: 'What frontend technologies does the user use?',
    expectedAnswer: 'Next.js, TypeScript, and Tailwind CSS',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-tech-5',
    question: 'What equipment does the user use for recording videos?',
    expectedAnswer:
      'Sony A7IV camera for recording, DaVinci Resolve for editing',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-tech-6',
    question: "What computer does the user have and what's their office setup?",
    expectedAnswer:
      'M2 MacBook Pro with two LG 27-inch monitors (setup cost around $4000)',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ PREFERENCES (4 questions) ============
  {
    id: 'cc-pref-1',
    question: 'Where does the user prefer to work from?',
    expectedAnswer:
      'Coffee shops rather than home. Favorite is Cafe Tortoni downtown.',
    category: 'preferences',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-pref-2',
    question: 'How does the user prefer to learn new things?',
    expectedAnswer:
      'Prefers reading documentation over watching videos',
    category: 'preferences',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-pref-3',
    question: "What is the user's favorite programming book?",
    expectedAnswer: 'The Pragmatic Programmer',
    category: 'preferences',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-pref-4',
    question:
      'What tools does the user use for notes and task management?',
    expectedAnswer: 'Notion for notes, Linear for task management on DevMetrics',
    category: 'preferences',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ TEMPORAL (4 questions) ============
  {
    id: 'cc-temp-1',
    question: 'When is DevMetrics launching its beta version?',
    expectedAnswer: 'November 15th',
    category: 'temporal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'cc-temp-2',
    question: 'What conference is the user attending and when?',
    expectedAnswer: 'React Summit in Amsterdam, in mid-October',
    category: 'temporal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-temp-3',
    question:
      'What event is the user speaking at and what is the topic?',
    expectedAnswer:
      "Buenos Aires JavaScript meetup, presenting about 'Building with the AI SDK'",
    category: 'temporal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-temp-4',
    question: "What is the user's subscriber goal for end of year?",
    expectedAnswer: '200,000 subscribers (currently at 150,000)',
    category: 'temporal',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ COMPLEX (5 questions - require inference) ============
  {
    id: 'cc-complex-1',
    question:
      "Who are all the people involved in the user's SaaS project DevMetrics?",
    expectedAnswer:
      'Martín (founder/developer) and Sofia (design and marketing partner)',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'cc-complex-2',
    question:
      'What connections does the user have to people working at large tech companies?',
    expectedAnswer:
      'Carlos works at MercadoLibre, Ana works at Globant, Roberto (mentor) works at Google',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'cc-complex-3',
    question:
      "What events or conferences has the user participated in or plans to attend?",
    expectedAnswer:
      'VidCon (last year, where he met James), React Summit in Amsterdam (upcoming, mid-October), Buenos Aires JavaScript meetup (speaking next week)',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'cc-complex-4',
    question:
      'Describe the user\'s typical morning routine.',
    expectedAnswer:
      'Starts at 6 AM with a workout, then writes code until noon',
    category: 'complex',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'cc-complex-5',
    question:
      'What career path did the user follow before becoming a content creator?',
    expectedAnswer:
      'Studied Computer Engineering at Universidad de Buenos Aires (dropped out in 4th year), then worked as a frontend developer at TechFlow for 3 years before starting YouTube',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
];
