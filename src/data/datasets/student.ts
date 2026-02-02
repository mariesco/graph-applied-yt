// src/data/datasets/student.ts
// Dataset: Computer Science Student (Tomás) - 7 days, 35 messages

import type { Dataset } from '@/lib/types';

export const studentDataset: Dataset = {
  id: 'student',
  name: 'Computer Science Student',
  description:
    'A CS student named Tomás studying at UNAM in Mexico City. This dataset simulates 7 days of conversation revealing academic life, projects, relationships, and career aspirations.',
  persona: {
    name: 'Tomás',
    occupation: 'CS Student & Intern',
    context:
      'Tomás is a 21-year-old Computer Science student in his third year at UNAM (Universidad Nacional Autónoma de México) in Mexico City. Originally from Guadalajara, he balances university, a part-time internship at Rappi, and various side projects.',
  },
  days: [
    {
      dayNumber: 1,
      dayLabel: 'Monday - Introduction',
      messages: [
        {
          role: 'user',
          content:
            "Hey! I'm Tomás, 21 years old. I'm a third-year Computer Science student at UNAM here in Mexico City.",
          metadata: {
            expectedEntities: ['Tomás', 'UNAM', 'Mexico City'],
            expectedRelations: ['PARTICIPATES_IN', 'LOCATED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "I'm originally from Guadalajara, Jalisco. I moved to CDMX for university and share an apartment near campus with my roommate Diego, who's also a CS student.",
          metadata: {
            expectedEntities: ['Guadalajara', 'Diego'],
            expectedRelations: ['LOCATED_IN', 'KNOWS'],
          },
        },
        {
          role: 'user',
          content:
            'My favorite programming language is Python. I also know JavaScript and Java pretty well, and I\'m currently learning Go.',
          metadata: {
            expectedEntities: ['Python', 'JavaScript', 'Java', 'Go'],
            expectedRelations: ['USES', 'PREFERS'],
          },
        },
        {
          role: 'user',
          content:
            "I use VS Code with Vim keybindings for coding. My laptop is a ThinkPad running Ubuntu. For heavier tasks, I use the university computer lab.",
          metadata: {
            expectedEntities: ['VS Code', 'ThinkPad', 'Ubuntu'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            'My parents still live in Guadalajara. My dad is an engineer at a car manufacturing plant and my mom is a high school math teacher.',
          metadata: {
            expectedEntities: ['Guadalajara'],
            expectedRelations: ['LOCATED_IN'],
          },
        },
      ],
    },
    {
      dayNumber: 2,
      dayLabel: 'Tuesday - University & Classes',
      messages: [
        {
          role: 'user',
          content:
            'My favorite professor is Professor García. He teaches Algorithms and Data Structures. His classes are challenging but I learn so much.',
          metadata: {
            expectedEntities: ['Professor García'],
            expectedRelations: ['KNOWS'],
          },
        },
        {
          role: 'user',
          content:
            "I'm taking a Machine Learning class this semester. Sofía is my study partner for it - she's the top student in our ML class.",
          metadata: {
            expectedEntities: ['Sofía', 'Machine Learning'],
            expectedRelations: ['KNOWS', 'INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "I haven't started my thesis yet, but I'm thinking about doing it on computer vision or NLP. Need to pick a topic by next semester.",
          metadata: {
            expectedEntities: ['computer vision', 'NLP'],
            expectedRelations: ['INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "I prefer studying at the central library at UNAM, specifically the quiet floor on the 3rd level. Great focus environment there.",
          metadata: {
            expectedEntities: ['UNAM central library'],
            expectedRelations: ['PREFERS', 'LOCATED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "I'm also taking Andrew Ng's Deep Learning Specialization on Coursera to supplement my university learning. About halfway through.",
          metadata: {
            expectedEntities: ['Deep Learning Specialization', 'Coursera'],
            expectedRelations: ['PARTICIPATES_IN'],
          },
        },
      ],
    },
    {
      dayNumber: 3,
      dayLabel: 'Wednesday - Internship & Work',
      messages: [
        {
          role: 'user',
          content:
            "I have a part-time internship at Rappi as a backend development intern. It's about 20 hours a week during the semester.",
          metadata: {
            expectedEntities: ['Rappi'],
            expectedRelations: ['WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            'My supervisor at Rappi is Laura, a senior developer who mentors the interns. She taught me a lot about writing production code.',
          metadata: {
            expectedEntities: ['Laura'],
            expectedRelations: ['KNOWS', 'WORKS_WITH'],
          },
        },
        {
          role: 'user',
          content:
            'At work, I use FastAPI for Python projects. Also been learning Node.js and Express there. Real-world experience is so different from school.',
          metadata: {
            expectedEntities: ['FastAPI', 'Node.js', 'Express'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            'The internship ends at the end of the semester. There might be a possibility to extend or convert to full-time if things go well.',
          metadata: {
            expectedEntities: [],
            expectedRelations: ['SCHEDULED_FOR'],
          },
        },
        {
          role: 'user',
          content:
            'Alejandro is the president of the CS student organization at UNAM. He actually helped me get the Rappi internship through his network.',
          metadata: {
            expectedEntities: ['Alejandro'],
            expectedRelations: ['KNOWS'],
          },
        },
      ],
    },
    {
      dayNumber: 4,
      dayLabel: 'Thursday - Side Projects',
      messages: [
        {
          role: 'user',
          content:
            "I'm building a side project called StudyMate - a mobile app that helps students find study groups based on their classes.",
          metadata: {
            expectedEntities: ['StudyMate'],
            expectedRelations: ['OWNS', 'MANAGES'],
          },
        },
        {
          role: 'user',
          content:
            "StudyMate's tech stack is React Native for the mobile app, FastAPI for the backend, and PostgreSQL for the database.",
          metadata: {
            expectedEntities: ['React Native', 'PostgreSQL'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            'I also contribute to an open source Python library called PyViz for data visualization. Got my first PR merged last month!',
          metadata: {
            expectedEntities: ['PyViz'],
            expectedRelations: ['PARTICIPATES_IN'],
          },
        },
        {
          role: 'user',
          content:
            'I write a tech blog on Dev.to where I share tutorials about Python and web development. Got about 500 followers so far.',
          metadata: {
            expectedEntities: ['Dev.to'],
            expectedRelations: ['USES', 'OWNS'],
          },
        },
        {
          role: 'user',
          content:
            'My favorite programming book is Clean Code by Robert C. Martin. Every developer should read it at least once.',
          metadata: {
            expectedEntities: ['Clean Code'],
            expectedRelations: ['PREFERS'],
          },
        },
      ],
    },
    {
      dayNumber: 5,
      dayLabel: 'Friday - Hackathon Preparation',
      messages: [
        {
          role: 'user',
          content:
            "HackUNAM is next month - it's the university's annual hackathon. I'm really excited to participate this year.",
          metadata: {
            expectedEntities: ['HackUNAM'],
            expectedRelations: ['PARTICIPATES_IN', 'SCHEDULED_FOR'],
          },
        },
        {
          role: 'user',
          content:
            "My hackathon team includes Diego (my roommate), Sofía (my ML study partner), and Pablo who's a UI/UX student.",
          metadata: {
            expectedEntities: ['Pablo'],
            expectedRelations: ['KNOWS', 'WORKS_WITH'],
          },
        },
        {
          role: 'user',
          content:
            "Our project idea is an AI-powered accessibility tool for visually impaired students. It would help them navigate campus and access learning materials.",
          metadata: {
            expectedEntities: ['AI accessibility tool'],
            expectedRelations: ['MANAGES'],
          },
        },
        {
          role: 'user',
          content:
            "Sofía is handling the machine learning components, Pablo the design, Diego the backend, and I'm doing the mobile app and integration.",
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
        {
          role: 'user',
          content:
            'Finals are in about 6 weeks, mid-December. Going to be intense balancing hackathon prep, internship, and exam studying.',
          metadata: {
            expectedEntities: [],
            expectedRelations: ['SCHEDULED_FOR'],
          },
        },
      ],
    },
    {
      dayNumber: 6,
      dayLabel: 'Saturday - Personal Life',
      messages: [
        {
          role: 'user',
          content:
            "My girlfriend is Mariana. She studies Industrial Design at UNAM. We met at a university cultural event freshman year.",
          metadata: {
            expectedEntities: ['Mariana', 'Industrial Design'],
            expectedRelations: ['KNOWS'],
          },
        },
        {
          role: 'user',
          content:
            'I play soccer as a midfielder on the CS department team. We practice twice a week and have matches on weekends.',
          metadata: {
            expectedEntities: ['soccer'],
            expectedRelations: ['INTERESTED_IN', 'PARTICIPATES_IN'],
          },
        },
        {
          role: 'user',
          content:
            'For gaming, I play Valorant with my high school friend Carlos from Guadalajara. We play online most weekends.',
          metadata: {
            expectedEntities: ['Valorant', 'Carlos'],
            expectedRelations: ['INTERESTED_IN', 'KNOWS'],
          },
        },
        {
          role: 'user',
          content:
            'My younger sister Isabella is 17, still in high school in Guadalajara. She says she might want to study engineering too.',
          metadata: {
            expectedEntities: ['Isabella'],
            expectedRelations: ['KNOWS'],
          },
        },
        {
          role: 'user',
          content:
            'My favorite coffee shop is Café Punta del Cielo near campus. I go there when I want a change from the library.',
          metadata: {
            expectedEntities: ['Café Punta del Cielo'],
            expectedRelations: ['PREFERS'],
          },
        },
      ],
    },
    {
      dayNumber: 7,
      dayLabel: 'Sunday - Future Plans',
      messages: [
        {
          role: 'user',
          content:
            'I have about 3 semesters left, so roughly 1.5 years until graduation. Feels like time is flying.',
          metadata: {
            expectedEntities: [],
            expectedRelations: ['SCHEDULED_FOR'],
          },
        },
        {
          role: 'user',
          content:
            "I'm really interested in machine learning and AI. That's why I'm taking the Coursera course and considering that direction for my thesis.",
          metadata: {
            expectedEntities: ['machine learning', 'AI'],
            expectedRelations: ['INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            'After graduation, I want to work at a top tech company. Maybe even apply to companies in the US or Europe if the opportunity is right.',
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
        {
          role: 'user',
          content:
            'I might pursue graduate studies eventually. Professor García mentioned that with my grades, I could apply for research programs.',
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
        {
          role: 'user',
          content:
            "Thanks for chatting! I prefer learning through a combination of video tutorials, hands-on coding, and reading documentation. That's how I learn best.",
          metadata: {
            expectedEntities: [],
            expectedRelations: ['PREFERS'],
          },
        },
      ],
    },
  ],
  totalMessages: 35,
};
