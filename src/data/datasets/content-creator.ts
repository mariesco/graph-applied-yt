// src/data/datasets/content-creator.ts
// Dataset: Tech content creator (Martín) - 7 days, 35 messages

import type { Dataset } from '@/lib/types';

export const contentCreatorDataset: Dataset = {
  id: 'content-creator',
  name: 'Tech Content Creator',
  description:
    'A tech content creator named Martín who runs a YouTube channel about programming and AI. This dataset simulates 7 days of conversation revealing personal info, projects, preferences, and relationships.',
  persona: {
    name: 'Martín',
    occupation: 'Tech Content Creator',
    context:
      'Martín is a 28-year-old tech content creator based in Buenos Aires, Argentina. He runs a YouTube channel called CodeWithMartin focused on web development and AI tutorials.',
  },
  days: [
    {
      dayNumber: 1,
      dayLabel: 'Monday - Introduction',
      messages: [
        {
          role: 'user',
          content:
            "Hey! I'm Martín, I'm 28 years old and I live in Buenos Aires, Argentina. I run a YouTube channel called CodeWithMartin.",
          metadata: {
            expectedEntities: ['Martín', 'Buenos Aires', 'CodeWithMartin'],
            expectedRelations: ['LOCATED_IN', 'OWNS'],
          },
        },
        {
          role: 'user',
          content:
            'My channel focuses on web development tutorials and AI content. I currently have about 150,000 subscribers.',
          metadata: {
            expectedEntities: ['web development', 'AI'],
            expectedRelations: ['INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            'I mainly use Next.js, TypeScript, and Tailwind CSS for my projects. Python for anything AI related.',
          metadata: {
            expectedEntities: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Python'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            "My best friend Carlos is also a developer. He works at MercadoLibre and we've been friends since university.",
          metadata: {
            expectedEntities: ['Carlos', 'MercadoLibre'],
            expectedRelations: ['KNOWS', 'WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            'I prefer working from coffee shops rather than staying home. My favorite is Cafe Tortoni downtown.',
          metadata: {
            expectedEntities: ['Cafe Tortoni'],
            expectedRelations: ['PREFERS', 'LOCATED_IN'],
          },
        },
      ],
    },
    {
      dayNumber: 2,
      dayLabel: 'Tuesday - Projects',
      messages: [
        {
          role: 'user',
          content:
            "I'm currently working on a new video series about building AI agents. It's going to be a 5-part series.",
          metadata: {
            expectedEntities: ['AI agents series'],
            expectedRelations: ['MANAGES'],
          },
        },
        {
          role: 'user',
          content:
            "I'm also building a SaaS product called DevMetrics that helps developers track their coding habits.",
          metadata: {
            expectedEntities: ['DevMetrics'],
            expectedRelations: ['OWNS', 'MANAGES'],
          },
        },
        {
          role: 'user',
          content:
            'For DevMetrics, I partnered with my friend Sofia. She handles the design and marketing side.',
          metadata: {
            expectedEntities: ['Sofia'],
            expectedRelations: ['KNOWS', 'WORKS_WITH'],
          },
        },
        {
          role: 'user',
          content:
            'The tech stack for DevMetrics is Next.js, PostgreSQL, and we deploy on Vercel.',
          metadata: {
            expectedEntities: ['PostgreSQL', 'Vercel'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            'I have a sponsorship deal with DigitalOcean for my YouTube videos. Been working with them for 2 years.',
          metadata: {
            expectedEntities: ['DigitalOcean'],
            expectedRelations: ['WORKS_WITH'],
          },
        },
      ],
    },
    {
      dayNumber: 3,
      dayLabel: 'Wednesday - Team & Relationships',
      messages: [
        {
          role: 'user',
          content:
            "My editor is named Lucas. He's been editing my videos for about 18 months now.",
          metadata: {
            expectedEntities: ['Lucas'],
            expectedRelations: ['WORKS_WITH'],
          },
        },
        {
          role: 'user',
          content:
            'My girlfriend Ana is a UX designer at Globant. We met at a tech conference 2 years ago.',
          metadata: {
            expectedEntities: ['Ana', 'Globant'],
            expectedRelations: ['KNOWS', 'WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            "Ana and I are planning to attend the React Summit in Amsterdam next month. It's in mid-October.",
          metadata: {
            expectedEntities: ['React Summit', 'Amsterdam'],
            expectedRelations: ['PARTICIPATES_IN', 'SCHEDULED_FOR'],
          },
        },
        {
          role: 'user',
          content:
            "I recently joined a mastermind group with other YouTubers. There's Fernando who does finance content and Lucia who does design.",
          metadata: {
            expectedEntities: ['Fernando', 'Lucia', 'mastermind group'],
            expectedRelations: ['KNOWS', 'PARTICIPATES_IN'],
          },
        },
        {
          role: 'user',
          content:
            "My younger brother Diego is starting to learn programming. He's 22 and studying computer science.",
          metadata: {
            expectedEntities: ['Diego'],
            expectedRelations: ['KNOWS'],
          },
        },
      ],
    },
    {
      dayNumber: 4,
      dayLabel: 'Thursday - Preferences & Habits',
      messages: [
        {
          role: 'user',
          content:
            'I always start my day at 6 AM with a workout. Then I write code until noon.',
          metadata: {
            expectedEntities: [],
            expectedRelations: ['PREFERS'],
          },
        },
        {
          role: 'user',
          content:
            'For code editing, I exclusively use VS Code with the Catppuccin theme. Tried Cursor but went back to VS Code.',
          metadata: {
            expectedEntities: ['VS Code', 'Cursor'],
            expectedRelations: ['USES', 'PREFERS'],
          },
        },
        {
          role: 'user',
          content:
            "My favorite programming language is TypeScript. I also really enjoy working with Rust but don't use it much.",
          metadata: {
            expectedEntities: ['TypeScript', 'Rust'],
            expectedRelations: ['PREFERS', 'USES'],
          },
        },
        {
          role: 'user',
          content:
            'I record all my videos on a Sony A7IV camera and edit them in DaVinci Resolve.',
          metadata: {
            expectedEntities: ['Sony A7IV', 'DaVinci Resolve'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            "For learning, I prefer reading documentation over watching videos. Ironic since I make videos, I know!",
          metadata: {
            expectedEntities: [],
            expectedRelations: ['PREFERS'],
          },
        },
      ],
    },
    {
      dayNumber: 5,
      dayLabel: 'Friday - Events & Plans',
      messages: [
        {
          role: 'user',
          content:
            "I'm giving a talk at the Buenos Aires JavaScript meetup next week. The topic is 'Building with the AI SDK'.",
          metadata: {
            expectedEntities: ['Buenos Aires JavaScript meetup'],
            expectedRelations: ['PARTICIPATES_IN', 'SCHEDULED_FOR'],
          },
        },
        {
          role: 'user',
          content:
            "DevMetrics is launching its beta version on November 15th. We're aiming for 100 beta users.",
          metadata: {
            expectedEntities: [],
            expectedRelations: ['SCHEDULED_FOR'],
          },
        },
        {
          role: 'user',
          content:
            'I have a collaboration video planned with a creator named James from the UK. We met at VidCon last year.',
          metadata: {
            expectedEntities: ['James', 'VidCon'],
            expectedRelations: ['KNOWS', 'WORKS_WITH', 'PARTICIPATES_IN'],
          },
        },
        {
          role: 'user',
          content:
            "I'm thinking about creating a paid course on Udemy about building AI applications with Next.js.",
          metadata: {
            expectedEntities: ['Udemy', 'AI course'],
            expectedRelations: ['INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "My goal is to reach 200,000 subscribers by the end of the year. I'm at 150,000 now.",
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
      ],
    },
    {
      dayNumber: 6,
      dayLabel: 'Saturday - Deep Topics',
      messages: [
        {
          role: 'user',
          content:
            "I studied Computer Engineering at Universidad de Buenos Aires but dropped out in my 4th year to focus on content.",
          metadata: {
            expectedEntities: ['Universidad de Buenos Aires'],
            expectedRelations: ['PARTICIPATES_IN'],
          },
        },
        {
          role: 'user',
          content:
            "Before YouTube, I worked at a startup called TechFlow as a frontend developer for 3 years.",
          metadata: {
            expectedEntities: ['TechFlow'],
            expectedRelations: ['WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            "My mentor in tech is Roberto, a senior architect at Google. He helped me a lot when I was starting out.",
          metadata: {
            expectedEntities: ['Roberto', 'Google'],
            expectedRelations: ['KNOWS', 'WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            "I'm really interested in the intersection of AI and education. I think that's where my content is heading.",
          metadata: {
            expectedEntities: ['AI and education'],
            expectedRelations: ['INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            'Currently reading "The Pragmatic Programmer" again. It\'s probably my favorite programming book.',
          metadata: {
            expectedEntities: ['The Pragmatic Programmer'],
            expectedRelations: ['PREFERS'],
          },
        },
      ],
    },
    {
      dayNumber: 7,
      dayLabel: 'Sunday - Wrap-up',
      messages: [
        {
          role: 'user',
          content:
            'My parents live in Mendoza. My dad is a doctor and my mom is a teacher. I visit them every couple of months.',
          metadata: {
            expectedEntities: ['Mendoza'],
            expectedRelations: ['KNOWS', 'LOCATED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "Besides coding, I love playing guitar. I've been playing for 10 years. Ana says I should make music videos too.",
          metadata: {
            expectedEntities: ['guitar'],
            expectedRelations: ['INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "My office setup includes an M2 MacBook Pro and two LG 27-inch monitors. The setup cost me around $4000.",
          metadata: {
            expectedEntities: ['M2 MacBook Pro', 'LG monitors'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            "I keep all my project notes in Notion and use Linear for task management on DevMetrics.",
          metadata: {
            expectedEntities: ['Notion', 'Linear'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            'Thanks for chatting with me this week! Looking forward to sharing more updates as DevMetrics develops.',
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
      ],
    },
  ],
  totalMessages: 35,
};
