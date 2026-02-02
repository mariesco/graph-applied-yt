// src/data/datasets/startup-founder.ts
// Dataset: SaaS Startup Founder (Carolina) - 7 days, 35 messages

import type { Dataset } from '@/lib/types';

export const startupFounderDataset: Dataset = {
  id: 'startup-founder',
  name: 'SaaS Startup Founder',
  description:
    'A B2B SaaS startup founder named Carolina who runs a data integration company called DataFlow. This dataset simulates 7 days of conversation revealing business info, team, investors, and personal details.',
  persona: {
    name: 'Carolina',
    occupation: 'Founder & CEO',
    context:
      'Carolina is a 32-year-old startup founder based in Santiago, Chile. She runs DataFlow, a B2B SaaS platform for data integration and analytics pipelines that has raised $3.5M in Series A funding.',
  },
  days: [
    {
      dayNumber: 1,
      dayLabel: 'Monday - Introduction',
      messages: [
        {
          role: 'user',
          content:
            "Hi! I'm Carolina, I'm 32 years old and I live in Santiago, Chile. I'm the founder and CEO of a B2B SaaS startup called DataFlow.",
          metadata: {
            expectedEntities: ['Carolina', 'Santiago', 'DataFlow'],
            expectedRelations: ['LOCATED_IN', 'OWNS'],
          },
        },
        {
          role: 'user',
          content:
            'DataFlow is a platform for data integration and analytics pipelines. We help companies connect their data sources and build real-time analytics dashboards.',
          metadata: {
            expectedEntities: ['data integration', 'analytics'],
            expectedRelations: ['INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "We've raised $3.5M in our Series A round. Currently at $800K ARR with 45 paying customers, mostly enterprise clients in Latin America.",
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
        {
          role: 'user',
          content:
            'I studied Computer Science at Universidad de Chile for my undergrad. Then I got an MBA from Stanford, which is where I really caught the startup bug.',
          metadata: {
            expectedEntities: ['Universidad de Chile', 'Stanford'],
            expectedRelations: ['PARTICIPATES_IN'],
          },
        },
        {
          role: 'user',
          content:
            "My parents live in Valparaíso, Chile. My dad is retired now but worked in shipping, and my mom runs a small bakery. I try to visit them monthly.",
          metadata: {
            expectedEntities: ['Valparaíso'],
            expectedRelations: ['LOCATED_IN'],
          },
        },
      ],
    },
    {
      dayNumber: 2,
      dayLabel: 'Tuesday - Team & Co-founder',
      messages: [
        {
          role: 'user',
          content:
            'My co-founder is Andrés. He handles the technical side as our CTO. We worked together at a fintech company called PayLatam before starting DataFlow.',
          metadata: {
            expectedEntities: ['Andrés', 'PayLatam'],
            expectedRelations: ['KNOWS', 'WORKS_WITH', 'WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            'Before founding DataFlow, I was VP of Engineering at PayLatam for about 4 years. Great experience but I always wanted to build something of my own.',
          metadata: {
            expectedEntities: ['PayLatam'],
            expectedRelations: ['WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            'Our team has grown to 15 employees now. Francisca is our Head of Sales - she joined us from Salesforce about 8 months ago and has been crushing it.',
          metadata: {
            expectedEntities: ['Francisca', 'Salesforce'],
            expectedRelations: ['WORKS_WITH', 'WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            'Camila is our Head of Product. She previously worked at Spotify in their data team. Her product sense is incredible.',
          metadata: {
            expectedEntities: ['Camila', 'Spotify'],
            expectedRelations: ['WORKS_WITH', 'WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            "My husband Miguel is actually a venture capitalist at Austral Ventures. He can't invest in us obviously, but his industry knowledge helps a lot.",
          metadata: {
            expectedEntities: ['Miguel', 'Austral Ventures'],
            expectedRelations: ['KNOWS', 'WORKS_AT'],
          },
        },
      ],
    },
    {
      dayNumber: 3,
      dayLabel: 'Wednesday - Tech Stack & Product',
      messages: [
        {
          role: 'user',
          content:
            'Our tech stack is pretty modern. The backend is written in Go for the core data processing engine. We chose Go for its performance and concurrency model.',
          metadata: {
            expectedEntities: ['Go'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            'For databases, we use PostgreSQL for transactional data and ClickHouse for analytics. ClickHouse has been amazing for handling our analytics workloads.',
          metadata: {
            expectedEntities: ['PostgreSQL', 'ClickHouse'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            'The frontend is React with TypeScript, using the Chakra UI component library. Our design system is clean and accessible.',
          metadata: {
            expectedEntities: ['React', 'TypeScript', 'Chakra UI'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            'We use Apache Kafka for real-time data streaming. Everything runs on AWS. Our infrastructure costs are about $15k/month currently.',
          metadata: {
            expectedEntities: ['Apache Kafka', 'AWS'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            "We're building a new AI-powered data anomaly detection feature for enterprise clients. It should be ready for beta in October and full launch end of November.",
          metadata: {
            expectedEntities: ['AI anomaly detection'],
            expectedRelations: ['MANAGES', 'SCHEDULED_FOR'],
          },
        },
      ],
    },
    {
      dayNumber: 4,
      dayLabel: 'Thursday - Investors & Advisors',
      messages: [
        {
          role: 'user',
          content:
            'Our lead investor is Patricia from LatAm Ventures. She led our Series A round and has been an amazing board member.',
          metadata: {
            expectedEntities: ['Patricia', 'LatAm Ventures'],
            expectedRelations: ['KNOWS', 'WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            "My mentor Eduardo is a serial entrepreneur who sold his company to Microsoft a few years back. He's taught me so much about scaling.",
          metadata: {
            expectedEntities: ['Eduardo', 'Microsoft'],
            expectedRelations: ['KNOWS'],
          },
        },
        {
          role: 'user',
          content:
            'We also work with Rodrigo as our CFO-as-a-service consultant. He handles our financial planning and helps prepare for board meetings.',
          metadata: {
            expectedEntities: ['Rodrigo'],
            expectedRelations: ['WORKS_WITH'],
          },
        },
        {
          role: 'user',
          content:
            'Our biggest enterprise client is Banco Estado. Roberto is our main contact there. Landing that account was a huge milestone for us.',
          metadata: {
            expectedEntities: ['Banco Estado', 'Roberto'],
            expectedRelations: ['WORKS_WITH', 'KNOWS'],
          },
        },
        {
          role: 'user',
          content:
            "Board meetings are on the last Thursday of every quarter. We're planning to raise Series B in Q3 next year, targeting $10M.",
          metadata: {
            expectedEntities: [],
            expectedRelations: ['SCHEDULED_FOR'],
          },
        },
      ],
    },
    {
      dayNumber: 5,
      dayLabel: 'Friday - Growth & Expansion',
      messages: [
        {
          role: 'user',
          content:
            "We're planning to expand to Mexico and Colombia in Q2 next year. Both markets have huge potential for our product.",
          metadata: {
            expectedEntities: ['Mexico', 'Colombia'],
            expectedRelations: ['INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "I'm attending the SaaStr Annual conference in San Francisco next month. It's the biggest SaaS conference and great for meeting potential investors.",
          metadata: {
            expectedEntities: ['SaaStr Annual', 'San Francisco'],
            expectedRelations: ['PARTICIPATES_IN', 'SCHEDULED_FOR'],
          },
        },
        {
          role: 'user',
          content:
            "My Stanford friend Jennifer works as a product manager at Stripe now. We usually catch up whenever I'm in the Bay Area for conferences.",
          metadata: {
            expectedEntities: ['Jennifer', 'Stripe'],
            expectedRelations: ['KNOWS', 'WORKS_AT'],
          },
        },
        {
          role: 'user',
          content:
            'For team collaboration, we use Linear for project management, Notion for documentation, and Slack for communication. Async-first approach.',
          metadata: {
            expectedEntities: ['Linear', 'Notion', 'Slack'],
            expectedRelations: ['USES'],
          },
        },
        {
          role: 'user',
          content:
            'My management style is async-first communication, weekly all-hands meetings, and monthly 1-on-1s with my direct reports.',
          metadata: {
            expectedEntities: [],
            expectedRelations: ['PREFERS'],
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
            'Outside of work, I love hiking in the Andes. Miguel and I try to do a big hike at least once a month when things are less hectic.',
          metadata: {
            expectedEntities: ['Andes'],
            expectedRelations: ['INTERESTED_IN'],
          },
        },
        {
          role: 'user',
          content:
            "I'm also really into wine tasting. Chilean Carménère is my favorite varietal. We have a small collection at home that I'm quite proud of.",
          metadata: {
            expectedEntities: ['Chilean Carménère'],
            expectedRelations: ['PREFERS'],
          },
        },
        {
          role: 'user',
          content:
            'My younger sister Valentina works in marketing at a big consumer goods company. She keeps telling me to invest more in brand marketing.',
          metadata: {
            expectedEntities: ['Valentina'],
            expectedRelations: ['KNOWS'],
          },
        },
        {
          role: 'user',
          content:
            "For important meetings with investors or key clients, I prefer going to a quiet café called Café Literario in Providencia. Great atmosphere.",
          metadata: {
            expectedEntities: ['Café Literario', 'Providencia'],
            expectedRelations: ['PREFERS', 'LOCATED_IN'],
          },
        },
        {
          role: 'user',
          content:
            'My favorite startup book is "The Hard Thing About Hard Things" by Ben Horowitz. Every founder should read it.',
          metadata: {
            expectedEntities: ['The Hard Thing About Hard Things'],
            expectedRelations: ['PREFERS'],
          },
        },
      ],
    },
    {
      dayNumber: 7,
      dayLabel: 'Sunday - Reflections & Future',
      messages: [
        {
          role: 'user',
          content:
            "Looking back, the hardest part of this journey was the pivot we made 18 months ago. We originally started as a different product entirely.",
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
        {
          role: 'user',
          content:
            "Andrés and I make a great team because we complement each other. He's deep in the technical details while I focus on business and customers.",
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
        {
          role: 'user',
          content:
            "The AI feature we're building could be transformational. If we execute well, it could double our ARR within a year.",
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
        {
          role: 'user',
          content:
            "I sometimes think about what's next after DataFlow. Maybe I'll become an investor like Eduardo, or start another company. But that's far in the future.",
          metadata: {
            expectedEntities: [],
            expectedRelations: [],
          },
        },
        {
          role: 'user',
          content:
            "Thanks for listening to all of this! Building a startup is intense but rewarding. Can't wait to share more updates as we grow.",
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
