#!/usr/bin/env npx ts-node
/**
 * scripts/seed-dataset.ts
 *
 * Seeds the database with dataset conversations for testing.
 * Creates sessions and simulates conversations through both agents.
 *
 * Usage:
 *   npx ts-node --project tsconfig.scripts.json scripts/seed-dataset.ts
 *   npm run db:seed
 *
 * Options:
 *   --dataset <id>    Dataset ID to seed (default: content-creator)
 *   --no-extract      Skip entity extraction (faster)
 *   --no-responses    Skip generating AI responses (just create sessions)
 *   --reset-graph     Reset knowledge graph before seeding
 *
 * Environment:
 *   DATABASE_URL - PostgreSQL connection string
 *   OLLAMA_BASE_URL - Ollama server URL for AI responses
 */

import { config } from 'dotenv';
import { Pool } from 'pg';

// Load environment variables
config({ path: '.env.local' });
config({ path: '.env' });

// ============ Configuration ============

const DATABASE_URL =
  process.env.DATABASE_URL ||
  `postgresql://${process.env.POSTGRES_USER || 'postgres'}:${process.env.POSTGRES_PASSWORD || 'postgres'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || '5433'}/${process.env.POSTGRES_DB || 'memory_agents'}`;
const GRAPH_NAME = process.env.AGE_GRAPH_NAME || 'user_knowledge';
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const MODEL = process.env.AI_MODEL || process.env.VALIDATION_MODEL || 'llama3.2:8b';

// ============ Types ============

interface DatasetMessage {
  role: 'user';
  content: string;
}

interface DatasetDay {
  dayNumber: number;
  dayLabel: string;
  messages: DatasetMessage[];
}

interface Dataset {
  id: string;
  name: string;
  description: string;
  persona: {
    name: string;
    occupation: string;
    context: string;
  };
  days: DatasetDay[];
  totalMessages: number;
}

interface SeedOptions {
  datasetId: string;
  extract: boolean;
  generateResponses: boolean;
  resetGraph: boolean;
}

// ============ Datasets ============
// Inline dataset definition to avoid import issues with ts-node

const contentCreatorDataset: Dataset = {
  id: 'content-creator',
  name: 'Tech Content Creator',
  description:
    'A tech content creator named Martín who runs a YouTube channel about programming and AI.',
  persona: {
    name: 'Martín',
    occupation: 'Tech Content Creator',
    context:
      'Martín is a 28-year-old tech content creator based in Buenos Aires, Argentina. He runs a YouTube channel called CodeWithMartin.',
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
        },
        {
          role: 'user',
          content:
            'My channel focuses on web development tutorials and AI content. I currently have about 150,000 subscribers.',
        },
        {
          role: 'user',
          content:
            'I mainly use Next.js, TypeScript, and Tailwind CSS for my projects. Python for anything AI related.',
        },
        {
          role: 'user',
          content:
            "My best friend Carlos is also a developer. He works at MercadoLibre and we've been friends since university.",
        },
        {
          role: 'user',
          content:
            'I prefer working from coffee shops rather than staying home. My favorite is Cafe Tortoni downtown.',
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
        },
        {
          role: 'user',
          content:
            "I'm also building a SaaS product called DevMetrics that helps developers track their coding habits.",
        },
        {
          role: 'user',
          content:
            'For DevMetrics, I partnered with my friend Sofia. She handles the design and marketing side.',
        },
        {
          role: 'user',
          content:
            'The tech stack for DevMetrics is Next.js, PostgreSQL, and we deploy on Vercel.',
        },
        {
          role: 'user',
          content:
            'I have a sponsorship deal with DigitalOcean for my YouTube videos. Been working with them for 2 years.',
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
        },
        {
          role: 'user',
          content:
            'My girlfriend Ana is a UX designer at Globant. We met at a tech conference 2 years ago.',
        },
        {
          role: 'user',
          content:
            "Ana and I are planning to attend the React Summit in Amsterdam next month. It's in mid-October.",
        },
        {
          role: 'user',
          content:
            "I recently joined a mastermind group with other YouTubers. There's Fernando who does finance content and Lucia who does design.",
        },
        {
          role: 'user',
          content:
            "My younger brother Diego is starting to learn programming. He's 22 and studying computer science.",
        },
      ],
    },
    {
      dayNumber: 4,
      dayLabel: 'Thursday - Preferences & Habits',
      messages: [
        {
          role: 'user',
          content: 'I always start my day at 6 AM with a workout. Then I write code until noon.',
        },
        {
          role: 'user',
          content:
            'For code editing, I exclusively use VS Code with the Catppuccin theme. Tried Cursor but went back to VS Code.',
        },
        {
          role: 'user',
          content:
            "My favorite programming language is TypeScript. I also really enjoy working with Rust but don't use it much.",
        },
        {
          role: 'user',
          content:
            'I record all my videos on a Sony A7IV camera and edit them in DaVinci Resolve.',
        },
        {
          role: 'user',
          content:
            "For learning, I prefer reading documentation over watching videos. Ironic since I make videos, I know!",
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
        },
        {
          role: 'user',
          content:
            "DevMetrics is launching its beta version on November 15th. We're aiming for 100 beta users.",
        },
        {
          role: 'user',
          content:
            'I have a collaboration video planned with a creator named James from the UK. We met at VidCon last year.',
        },
        {
          role: 'user',
          content:
            "I'm thinking about creating a paid course on Udemy about building AI applications with Next.js.",
        },
        {
          role: 'user',
          content:
            "My goal is to reach 200,000 subscribers by the end of the year. I'm at 150,000 now.",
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
            'I studied Computer Engineering at Universidad de Buenos Aires but dropped out in my 4th year to focus on content.',
        },
        {
          role: 'user',
          content:
            'Before YouTube, I worked at a startup called TechFlow as a frontend developer for 3 years.',
        },
        {
          role: 'user',
          content:
            'My mentor in tech is Roberto, a senior architect at Google. He helped me a lot when I was starting out.',
        },
        {
          role: 'user',
          content:
            "I'm really interested in the intersection of AI and education. I think that's where my content is heading.",
        },
        {
          role: 'user',
          content:
            'Currently reading "The Pragmatic Programmer" again. It\'s probably my favorite programming book.',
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
        },
        {
          role: 'user',
          content:
            "Besides coding, I love playing guitar. I've been playing for 10 years. Ana says I should make music videos too.",
        },
        {
          role: 'user',
          content:
            "My office setup includes an M2 MacBook Pro and two LG 27-inch monitors. The setup cost me around $4000.",
        },
        {
          role: 'user',
          content:
            'I keep all my project notes in Notion and use Linear for task management on DevMetrics.',
        },
        {
          role: 'user',
          content:
            'Thanks for chatting with me this week! Looking forward to sharing more updates as DevMetrics develops.',
        },
      ],
    },
  ],
  totalMessages: 35,
};

const DATASETS: Record<string, Dataset> = {
  'content-creator': contentCreatorDataset,
};

// ============ Utilities ============

function parseArgs(): SeedOptions {
  const args = process.argv.slice(2);
  let datasetId = 'content-creator';

  // Parse --dataset option
  const datasetIndex = args.indexOf('--dataset');
  if (datasetIndex !== -1 && args[datasetIndex + 1]) {
    datasetId = args[datasetIndex + 1];
  }

  return {
    datasetId,
    extract: !args.includes('--no-extract'),
    generateResponses: !args.includes('--no-responses'),
    resetGraph: args.includes('--reset-graph'),
  };
}

function getAllMessages(dataset: Dataset): Array<DatasetMessage & { dayNumber: number }> {
  const messages: Array<DatasetMessage & { dayNumber: number }> = [];
  for (const day of dataset.days) {
    for (const msg of day.messages) {
      messages.push({ ...msg, dayNumber: day.dayNumber });
    }
  }
  return messages;
}

// ============ Database Operations ============

async function createPool(): Promise<Pool> {
  const pool = new Pool({
    connectionString: DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10000,
  });

  try {
    const client = await pool.connect();
    client.release();
    return pool;
  } catch (error) {
    throw new Error(
      `Failed to connect to database: ${error instanceof Error ? error.message : 'unknown'}`
    );
  }
}

async function createSession(
  pool: Pool,
  name: string,
  agentType: 'no_memory' | 'with_kg',
  datasetId: string
): Promise<string> {
  const result = await pool.query(
    `INSERT INTO conversation_sessions (name, agent_type, model_provider, model_name, dataset_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [name, agentType, 'ollama', MODEL, datasetId]
  );
  return result.rows[0].id;
}

async function addMessage(
  pool: Pool,
  sessionId: string,
  role: string,
  content: string,
  dayNumber: number,
  messageIndex: number
): Promise<void> {
  await pool.query(
    `INSERT INTO messages (session_id, role, content, day_number, message_index)
     VALUES ($1, $2, $3, $4, $5)`,
    [sessionId, role, content, dayNumber, messageIndex]
  );
}

async function resetKnowledgeGraph(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');

    // Check if graph exists
    const result = await client.query("SELECT * FROM ag_catalog.ag_graph WHERE name = $1", [
      GRAPH_NAME,
    ]);

    if (result.rows.length > 0) {
      // Clear all nodes and relations
      await client.query(
        `SELECT * FROM cypher('${GRAPH_NAME}', $$ MATCH (n) DETACH DELETE n RETURN count(n) $$) as (count agtype)`
      );
    }
  } finally {
    client.release();
  }
}

// ============ AI Operations ============

async function checkOllama(): Promise<boolean> {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    return response.ok;
  } catch {
    return false;
  }
}

async function generateResponse(message: string, _context?: string): Promise<string> {
  const systemPrompt = _context
    ? `You are a helpful assistant. Here is relevant context about the user:\n\n${_context}\n\nUse this context to personalize your responses.`
    : 'You are a helpful assistant. Respond naturally to the user message.';

  const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message },
      ],
      stream: false,
      options: {
        temperature: 0.7,
        num_predict: 150,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama API error: ${response.status}`);
  }

  const data = (await response.json()) as { message?: { content: string } };
  return data.message?.content || '';
}

async function extractEntities(pool: Pool, text: string): Promise<void> {
  // Simple entity extraction using Ollama
  const extractionPrompt = `Extract entities from this text. Return JSON with "entities" array containing objects with "name", "type", and optional "properties".
Types: Person, Company, Project, Technology, Location, Preference, Event, Topic
Text: "${text}"
Only return valid JSON, no explanation.`;

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'user', content: extractionPrompt }],
        stream: false,
        format: 'json',
        options: { temperature: 0.1, num_predict: 500 },
      }),
    });

    if (!response.ok) return;

    const data = (await response.json()) as { message?: { content: string } };
    if (!data.message?.content) return;

    // Parse entities
    const content = data.message.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(content) as { entities?: Array<{ name: string; type: string }> };

    if (!parsed.entities || !Array.isArray(parsed.entities)) return;

    // Insert entities into graph
    const client = await pool.connect();
    try {
      await client.query("LOAD 'age'");
      await client.query('SET search_path = ag_catalog, "$user", public');

      for (const entity of parsed.entities) {
        if (!entity.name || !entity.type) continue;

        const id = entity.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
        const cypher = `
          MERGE (n:${entity.type} {id: '${id}'})
          ON CREATE SET n.name = '${entity.name.replace(/'/g, "\\'")}'
          RETURN n
        `;

        try {
          await client.query(
            `SELECT * FROM cypher('${GRAPH_NAME}', $$ ${cypher} $$) as (n agtype)`
          );
        } catch {
          // Ignore individual entity errors
        }
      }
    } finally {
      client.release();
    }
  } catch {
    // Extraction is best-effort
  }
}

async function getGraphContext(pool: Pool): Promise<string> {
  const client = await pool.connect();
  try {
    await client.query("LOAD 'age'");
    await client.query('SET search_path = ag_catalog, "$user", public');

    const result = await client.query(`
      SELECT * FROM cypher('${GRAPH_NAME}', $$
        MATCH (n)
        RETURN labels(n)[0] as type, n.name as name
        LIMIT 20
      $$) as (type agtype, name agtype)
    `);

    if (result.rows.length === 0) return '';

    const entities = result.rows
      .map((row) => {
        const type = JSON.parse(row.type);
        const name = JSON.parse(row.name);
        return `- ${name} (${type})`;
      })
      .join('\n');

    return `Known entities:\n${entities}`;
  } catch {
    return '';
  } finally {
    client.release();
  }
}

// ============ Main ============

async function main(): Promise<void> {
  const options = parseArgs();

  console.log('\n' + '='.repeat(60));
  console.log('DATASET SEEDING');
  console.log('='.repeat(60));
  console.log(`Dataset: ${options.datasetId}`);
  console.log(`Extract Entities: ${options.extract ? 'YES' : 'NO'}`);
  console.log(`Generate Responses: ${options.generateResponses ? 'YES' : 'NO'}`);
  console.log(`Reset Graph: ${options.resetGraph ? 'YES' : 'NO'}`);
  console.log('-'.repeat(60));

  // Get dataset
  const dataset = DATASETS[options.datasetId];
  if (!dataset) {
    console.error(`\n❌ Unknown dataset: ${options.datasetId}`);
    console.log('Available datasets:', Object.keys(DATASETS).join(', '));
    process.exit(1);
  }

  let pool: Pool | null = null;

  try {
    // Connect to database
    console.log('\n📦 Connecting to database...');
    pool = await createPool();
    console.log('  ✓ Connected\n');

    // Check Ollama if needed
    if (options.generateResponses || options.extract) {
      console.log('🤖 Checking Ollama...');
      const ollamaOk = await checkOllama();
      if (!ollamaOk) {
        console.log('  ⚠️  Ollama not available, disabling AI features');
        options.generateResponses = false;
        options.extract = false;
      } else {
        console.log(`  ✓ Ollama available (model: ${MODEL})\n`);
      }
    }

    // Reset graph if requested
    if (options.resetGraph) {
      console.log('🗑️  Resetting Knowledge Graph...');
      await resetKnowledgeGraph(pool);
      console.log('  ✓ Graph cleared\n');
    }

    // Create sessions
    console.log('📝 Creating sessions...');
    const noMemorySessionId = await createSession(
      pool,
      `${dataset.name} - No Memory (Seed)`,
      'no_memory',
      dataset.id
    );
    const withKGSessionId = await createSession(
      pool,
      `${dataset.name} - With KG (Seed)`,
      'with_kg',
      dataset.id
    );
    console.log(`  ✓ No-memory session: ${noMemorySessionId.slice(0, 8)}...`);
    console.log(`  ✓ With-KG session: ${withKGSessionId.slice(0, 8)}...\n`);

    // Process messages
    const messages = getAllMessages(dataset);
    console.log(`💬 Processing ${messages.length} messages...\n`);

    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const progress = `[${i + 1}/${messages.length}]`;

      process.stdout.write(`  ${progress} Day ${msg.dayNumber}: ${msg.content.slice(0, 40)}...`);

      // Add user message to both sessions
      await addMessage(pool, noMemorySessionId, 'user', msg.content, msg.dayNumber, i);
      await addMessage(pool, withKGSessionId, 'user', msg.content, msg.dayNumber, i);

      // Extract entities for with-KG session
      if (options.extract) {
        await extractEntities(pool, msg.content);
      }

      // Generate responses
      if (options.generateResponses) {
        // No-memory response
        const noMemoryResponse = await generateResponse(msg.content);
        await addMessage(pool, noMemorySessionId, 'assistant', noMemoryResponse, msg.dayNumber, i);

        // With-KG response
        const context = await getGraphContext(pool);
        const withKGResponse = await generateResponse(msg.content, context);
        await addMessage(pool, withKGSessionId, 'assistant', withKGResponse, msg.dayNumber, i);
      }

      console.log(' ✓');
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('✅ SEEDING COMPLETE');
    console.log('='.repeat(60));
    console.log(`\nSessions created:`);
    console.log(`  • No-memory: ${noMemorySessionId}`);
    console.log(`  • With-KG: ${withKGSessionId}`);
    console.log(`\nMessages processed: ${messages.length}`);
    console.log('\nNext steps:');
    console.log('  1. Run "npm run dev" to start the application');
    console.log('  2. Visit http://localhost:3000/demo to view the demo');
    console.log('  3. Visit http://localhost:3000/graph to explore the knowledge graph\n');
  } catch (error) {
    console.error('\n❌ Seeding failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

main();
