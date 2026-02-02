// src/data/questions/student.ts
// Evaluation questions for the student dataset (Tomás)
// 40 questions across all categories
// Note: These questions are designed for a Computer Science student persona

import type { EvaluationQuestion } from '@/lib/types';

export const studentQuestions: EvaluationQuestion[] = [
  // ============ PERSONAL (8 questions) ============
  {
    id: 'st-personal-1',
    question: "What is the user's name?",
    expectedAnswer: 'Tomás',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-personal-2',
    question: 'How old is the user?',
    expectedAnswer: '21 years old',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-personal-3',
    question: 'Where does the user live?',
    expectedAnswer: 'Mexico City, Mexico (in an apartment near campus)',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-personal-4',
    question: "What is the user's major?",
    expectedAnswer: 'Computer Science at UNAM (Universidad Nacional Autónoma de México)',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-personal-5',
    question: 'What year of university is the user in?',
    expectedAnswer: 'Third year (junior)',
    category: 'personal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-personal-6',
    question: 'Where is the user originally from?',
    expectedAnswer: 'Guadalajara, Jalisco',
    category: 'personal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-personal-7',
    question: 'What do the user\'s parents do?',
    expectedAnswer: 'Father is an engineer at a car manufacturing plant, mother is a high school math teacher',
    category: 'personal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-personal-8',
    question: "What are the user's hobbies?",
    expectedAnswer: 'Playing soccer (midfielder on the CS department team), video games (especially Valorant), and building side projects',
    category: 'personal',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ RELATIONSHIPS (10 questions) ============
  {
    id: 'st-rel-1',
    question: "Who is the user's roommate?",
    expectedAnswer: 'Diego, who is also a CS student and they share an apartment',
    category: 'relationships',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-rel-2',
    question: "Who is the user's girlfriend?",
    expectedAnswer: 'Mariana, who studies Industrial Design at UNAM',
    category: 'relationships',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-rel-3',
    question: 'Who is the user\'s favorite professor?',
    expectedAnswer: 'Professor García, who teaches Algorithms and Data Structures',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-rel-4',
    question: 'Who is the user\'s study group partner for machine learning?',
    expectedAnswer: 'Sofía, who is the top student in their ML class',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-rel-5',
    question: 'Who is the user\'s internship supervisor?',
    expectedAnswer: 'Laura, a senior developer at Rappi who mentors interns',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-rel-6',
    question: 'Who is the user\'s younger sister?',
    expectedAnswer: 'Isabella, who is 17 and still in high school in Guadalajara',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-rel-7',
    question: 'Who is the president of the CS student organization?',
    expectedAnswer: 'Alejandro, who helped the user get the Rappi internship',
    category: 'relationships',
    difficulty: 'hard',
    requiresInference: false,
  },
  {
    id: 'st-rel-8',
    question: 'Who are the user\'s teammates on the hackathon project?',
    expectedAnswer: 'Diego (roommate), Sofía (ML partner), and Pablo (UI/UX student)',
    category: 'relationships',
    difficulty: 'hard',
    requiresInference: false,
  },
  {
    id: 'st-rel-9',
    question: 'How did the user meet their girlfriend Mariana?',
    expectedAnswer: 'At a university cultural event freshman year',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-rel-10',
    question: 'Who is the user\'s gaming buddy?',
    expectedAnswer: 'Carlos, a high school friend from Guadalajara who they play Valorant with online',
    category: 'relationships',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ PROJECTS (8 questions) ============
  {
    id: 'st-proj-1',
    question: 'What is the user\'s current internship?',
    expectedAnswer: 'Part-time backend development intern at Rappi',
    category: 'projects',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-proj-2',
    question: 'What side project is the user building?',
    expectedAnswer:
      'A mobile app called StudyMate that helps students find study groups based on their classes',
    category: 'projects',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-proj-3',
    question: 'What hackathon is the user preparing for?',
    expectedAnswer: 'HackUNAM, the university\'s annual hackathon happening next month',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-proj-4',
    question: 'What is the hackathon project idea?',
    expectedAnswer: 'An AI-powered accessibility tool for visually impaired students',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-proj-5',
    question: 'What is the user\'s thesis topic?',
    expectedAnswer: 'Not started yet, but interested in doing it on computer vision or NLP',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-proj-6',
    question: 'What open source project does the user contribute to?',
    expectedAnswer: 'A Python library for data visualization called PyViz',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-proj-7',
    question: 'What online course is the user currently taking?',
    expectedAnswer: 'Andrew Ng\'s Deep Learning Specialization on Coursera',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-proj-8',
    question: 'What blog does the user write?',
    expectedAnswer: 'A tech blog on Dev.to where they share tutorials about Python and web development',
    category: 'projects',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ TECHNICAL (6 questions) ============
  {
    id: 'st-tech-1',
    question: 'What programming languages does the user know?',
    expectedAnswer: 'Python (best at), JavaScript, Java, and learning Go',
    category: 'technical',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-tech-2',
    question: "What is the user's favorite programming language?",
    expectedAnswer: 'Python',
    category: 'technical',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-tech-3',
    question: 'What code editor does the user use?',
    expectedAnswer: 'VS Code with Vim keybindings',
    category: 'technical',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-tech-4',
    question: 'What web framework does the user use for backend?',
    expectedAnswer: 'FastAPI for Python projects, also learning Node.js/Express',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-tech-5',
    question: 'What tech stack is the user using for StudyMate?',
    expectedAnswer: 'React Native for the mobile app, FastAPI for backend, PostgreSQL for database',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-tech-6',
    question: 'What computer does the user have?',
    expectedAnswer: 'A ThinkPad laptop running Ubuntu, plus uses the university computer lab for heavier tasks',
    category: 'technical',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ PREFERENCES (4 questions) ============
  {
    id: 'st-pref-1',
    question: 'Where does the user prefer to study?',
    expectedAnswer:
      'The central library at UNAM, specifically the quiet floor on the 3rd level',
    category: 'preferences',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-pref-2',
    question: 'What is the user\'s favorite coffee shop?',
    expectedAnswer: 'Café Punta del Cielo near campus',
    category: 'preferences',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-pref-3',
    question: 'How does the user prefer to learn?',
    expectedAnswer: 'Combination of video tutorials, hands-on coding, and reading documentation',
    category: 'preferences',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-pref-4',
    question: 'What is the user\'s favorite programming book?',
    expectedAnswer: 'Clean Code by Robert C. Martin',
    category: 'preferences',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ TEMPORAL (4 questions) ============
  {
    id: 'st-temp-1',
    question: 'When is the hackathon?',
    expectedAnswer: 'Next month (HackUNAM)',
    category: 'temporal',
    difficulty: 'easy',
    requiresInference: false,
  },
  {
    id: 'st-temp-2',
    question: 'When does the internship at Rappi end?',
    expectedAnswer: 'End of the semester, with possibility to extend or convert to full-time',
    category: 'temporal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-temp-3',
    question: 'When are the user\'s final exams?',
    expectedAnswer: 'In 6 weeks (mid-December)',
    category: 'temporal',
    difficulty: 'medium',
    requiresInference: false,
  },
  {
    id: 'st-temp-4',
    question: 'When does the user plan to graduate?',
    expectedAnswer: 'In about 1.5 years (has 3 semesters left)',
    category: 'temporal',
    difficulty: 'medium',
    requiresInference: false,
  },

  // ============ COMPLEX (5 questions - require inference) ============
  {
    id: 'st-complex-1',
    question:
      'Who are all the people in the user\'s study and project circle?',
    expectedAnswer:
      'Diego (roommate/hackathon teammate), Sofía (ML study partner/hackathon teammate), Pablo (UI/UX hackathon teammate), Alejandro (CS org president)',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'st-complex-2',
    question:
      'What is the user\'s complete tech stack knowledge?',
    expectedAnswer:
      'Languages: Python (strongest), JavaScript, Java, learning Go. Frameworks: FastAPI, React Native, Express. Databases: PostgreSQL. Tools: VS Code with Vim, Ubuntu',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'st-complex-3',
    question:
      'What are all the projects the user is currently working on?',
    expectedAnswer:
      'Rappi internship (backend development), StudyMate app (side project), HackUNAM hackathon (AI accessibility tool), PyViz open source contribution, Coursera Deep Learning course, Dev.to blog',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'st-complex-4',
    question:
      'Describe the user\'s weekly routine during the semester.',
    expectedAnswer:
      'University classes, part-time internship at Rappi, study sessions at the library, soccer practice with the CS team, working on side projects, gaming sessions with Carlos',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
  {
    id: 'st-complex-5',
    question:
      'What are the user\'s career goals and aspirations?',
    expectedAnswer:
      'Interested in machine learning/AI (taking courses, considering thesis topic), wants to work at a top tech company after graduation, possibly pursue graduate studies',
    category: 'complex',
    difficulty: 'hard',
    requiresInference: true,
  },
];
