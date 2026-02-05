'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Button } from '@/components/ui';

// SVG Diagram Components
function MemoryTypesDiagram() {
  return (
    <div className="my-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Context Window */}
        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-lg">📝</span>
            </div>
            <div>
              <div className="font-medium text-amber-800 dark:text-amber-200">Context Window</div>
              <div className="text-xs text-amber-600 dark:text-amber-400">Memoria de corto plazo</div>
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            El LLM recuerda lo que está en su ventana de contexto (últimos ~100k tokens).
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="warning" size="sm">Limitado</Badge>
            <span className="text-xs text-gray-500">Se pierde al cerrar sesión</span>
          </div>
        </div>

        {/* Semantic Memory (RAG) */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-lg">🔍</span>
            </div>
            <div>
              <div className="font-medium text-blue-800 dark:text-blue-200">Memoria Semántica</div>
              <div className="text-xs text-blue-600 dark:text-blue-400">RAG / Vector DB</div>
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            Busca documentos similares por embeddings. Bueno para búsqueda, malo para hechos.
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="info" size="sm">Aproximado</Badge>
            <span className="text-xs text-gray-500">Pierde relaciones</span>
          </div>
        </div>

        {/* Knowledge Graph */}
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-lg">🕸️</span>
            </div>
            <div>
              <div className="font-medium text-green-800 dark:text-green-200">Knowledge Graph</div>
              <div className="text-xs text-green-600 dark:text-green-400">Memoria estructurada</div>
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            Almacena hechos como entidades y relaciones. Preciso y navegable.
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="success" size="sm">Exacto</Badge>
            <span className="text-xs text-gray-500">Preserva estructura</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function MemoryComparisonTable() {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gray-100 dark:bg-gray-800">
            <th className="p-3 text-left font-medium text-gray-700 dark:text-gray-300">Característica</th>
            <th className="p-3 text-center font-medium text-amber-600 dark:text-amber-400">Context Window</th>
            <th className="p-3 text-center font-medium text-blue-600 dark:text-blue-400">RAG / Vectores</th>
            <th className="p-3 text-center font-medium text-green-600 dark:text-green-400">Knowledge Graph</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
          <tr>
            <td className="p-3 text-gray-600 dark:text-gray-400">Persiste entre sesiones</td>
            <td className="p-3 text-center">❌</td>
            <td className="p-3 text-center">✅</td>
            <td className="p-3 text-center">✅</td>
          </tr>
          <tr>
            <td className="p-3 text-gray-600 dark:text-gray-400">Hechos exactos</td>
            <td className="p-3 text-center">✅</td>
            <td className="p-3 text-center">⚠️</td>
            <td className="p-3 text-center">✅</td>
          </tr>
          <tr>
            <td className="p-3 text-gray-600 dark:text-gray-400">Relaciones entre entidades</td>
            <td className="p-3 text-center">⚠️</td>
            <td className="p-3 text-center">❌</td>
            <td className="p-3 text-center">✅</td>
          </tr>
          <tr>
            <td className="p-3 text-gray-600 dark:text-gray-400">Razonamiento multi-hop</td>
            <td className="p-3 text-center">⚠️</td>
            <td className="p-3 text-center">❌</td>
            <td className="p-3 text-center">✅</td>
          </tr>
          <tr>
            <td className="p-3 text-gray-600 dark:text-gray-400">Escalable</td>
            <td className="p-3 text-center">❌</td>
            <td className="p-3 text-center">✅</td>
            <td className="p-3 text-center">✅</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function MemoryProblemDiagram() {
  return (
    <div className="my-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
      <div className="flex flex-col md:flex-row items-center justify-center gap-8">
        {/* Sin Memoria */}
        <div className="flex flex-col items-center">
          <div className="text-sm font-medium text-red-600 dark:text-red-400 mb-2">Sin Memoria</div>
          <div className="relative">
            <svg width="200" height="160" viewBox="0 0 200 160" className="text-gray-400">
              <rect x="10" y="10" width="180" height="40" rx="8" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="2" />
              <text x="100" y="35" textAnchor="middle" className="fill-gray-600 dark:fill-gray-300 text-xs">Sesión 1: &quot;Soy Martín&quot;</text>

              <rect x="10" y="60" width="180" height="40" rx="8" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="2" />
              <text x="100" y="85" textAnchor="middle" className="fill-gray-600 dark:fill-gray-300 text-xs">Sesión 2: &quot;¿Cómo me llamo?&quot;</text>

              <rect x="10" y="110" width="180" height="40" rx="8" fill="#ef4444" fillOpacity="0.1" stroke="#ef4444" strokeWidth="2" />
              <text x="100" y="135" textAnchor="middle" className="fill-red-600 dark:fill-red-400 text-xs">&quot;No sé tu nombre&quot;</text>
            </svg>
          </div>
        </div>

        {/* Flecha */}
        <div className="text-4xl text-gray-400">→</div>

        {/* Con Memoria KG */}
        <div className="flex flex-col items-center">
          <div className="text-sm font-medium text-green-600 dark:text-green-400 mb-2">Con Knowledge Graph</div>
          <div className="relative">
            <svg width="200" height="160" viewBox="0 0 200 160" className="text-gray-400">
              <rect x="10" y="10" width="180" height="40" rx="8" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="2" />
              <text x="100" y="35" textAnchor="middle" className="fill-gray-600 dark:fill-gray-300 text-xs">Sesión 1: &quot;Soy Martín&quot;</text>

              <rect x="10" y="60" width="180" height="40" rx="8" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="2" />
              <text x="100" y="85" textAnchor="middle" className="fill-gray-600 dark:fill-gray-300 text-xs">Sesión 2: &quot;¿Cómo me llamo?&quot;</text>

              <rect x="10" y="110" width="180" height="40" rx="8" fill="#22c55e" fillOpacity="0.1" stroke="#22c55e" strokeWidth="2" />
              <text x="100" y="135" textAnchor="middle" className="fill-green-600 dark:fill-green-400 text-xs">&quot;¡Te llamás Martín!&quot;</text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

function KnowledgeGraphDiagram() {
  return (
    <div className="my-6 p-6 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
      <svg width="100%" height="280" viewBox="0 0 500 280" className="mx-auto">
        {/* Edges */}
        <line x1="250" y1="60" x2="120" y2="140" stroke="#8b5cf6" strokeWidth="2" markerEnd="url(#arrowhead)" />
        <line x1="250" y1="60" x2="380" y2="140" stroke="#8b5cf6" strokeWidth="2" markerEnd="url(#arrowhead)" />
        <line x1="250" y1="60" x2="250" y2="200" stroke="#8b5cf6" strokeWidth="2" markerEnd="url(#arrowhead)" />
        <line x1="120" y1="140" x2="120" y2="220" stroke="#8b5cf6" strokeWidth="2" markerEnd="url(#arrowhead)" />
        <line x1="380" y1="140" x2="380" y2="220" stroke="#8b5cf6" strokeWidth="2" markerEnd="url(#arrowhead)" />

        {/* Edge Labels */}
        <text x="170" y="90" className="fill-purple-600 dark:fill-purple-400 text-xs">trabaja_en</text>
        <text x="320" y="90" className="fill-purple-600 dark:fill-purple-400 text-xs">vive_en</text>
        <text x="265" y="130" className="fill-purple-600 dark:fill-purple-400 text-xs">le_gusta</text>
        <text x="85" y="185" className="fill-purple-600 dark:fill-purple-400 text-xs">usa</text>
        <text x="395" y="185" className="fill-purple-600 dark:fill-purple-400 text-xs">desde</text>

        {/* Arrow marker */}
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#8b5cf6" />
          </marker>
        </defs>

        {/* Nodes */}
        <circle cx="250" cy="50" r="35" fill="#3b82f6" />
        <text x="250" y="45" textAnchor="middle" className="fill-white text-xs font-medium">Persona</text>
        <text x="250" y="58" textAnchor="middle" className="fill-white text-xs">Martín</text>

        <circle cx="120" cy="140" r="35" fill="#22c55e" />
        <text x="120" y="135" textAnchor="middle" className="fill-white text-xs font-medium">Proyecto</text>
        <text x="120" y="148" textAnchor="middle" className="fill-white text-xs">Graph-App</text>

        <circle cx="380" cy="140" r="35" fill="#f59e0b" />
        <text x="380" y="135" textAnchor="middle" className="fill-white text-xs font-medium">Ubicación</text>
        <text x="380" y="148" textAnchor="middle" className="fill-white text-xs">Buenos Aires</text>

        <circle cx="250" cy="210" r="35" fill="#ec4899" />
        <text x="250" y="205" textAnchor="middle" className="fill-white text-xs font-medium">Tema</text>
        <text x="250" y="218" textAnchor="middle" className="fill-white text-xs">AI/ML</text>

        <circle cx="120" cy="230" r="30" fill="#06b6d4" />
        <text x="120" y="225" textAnchor="middle" className="fill-white text-xs font-medium">Tech</text>
        <text x="120" y="238" textAnchor="middle" className="fill-white text-xs">Next.js</text>

        <circle cx="380" cy="230" r="30" fill="#06b6d4" />
        <text x="380" y="225" textAnchor="middle" className="fill-white text-xs font-medium">Fecha</text>
        <text x="380" y="238" textAnchor="middle" className="fill-white text-xs">2024</text>
      </svg>
      <div className="flex flex-wrap justify-center gap-4 mt-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500" />
          <span className="text-xs text-gray-600 dark:text-gray-400">Persona</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span className="text-xs text-gray-600 dark:text-gray-400">Proyecto</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-amber-500" />
          <span className="text-xs text-gray-600 dark:text-gray-400">Ubicación</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-pink-500" />
          <span className="text-xs text-gray-600 dark:text-gray-400">Tema</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cyan-500" />
          <span className="text-xs text-gray-600 dark:text-gray-400">Tecnología</span>
        </div>
      </div>
    </div>
  );
}

function ArchitectureDiagram() {
  return (
    <div className="my-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl overflow-x-auto">
      <svg width="100%" height="400" viewBox="0 0 600 400" className="mx-auto min-w-[500px]">
        {/* Usuario */}
        <rect x="250" y="10" width="100" height="40" rx="8" fill="#3b82f6" />
        <text x="300" y="35" textAnchor="middle" className="fill-white text-sm font-medium">Usuario</text>

        {/* Flecha abajo */}
        <line x1="300" y1="50" x2="300" y2="80" stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrow2)" />

        {/* Capa API */}
        <rect x="200" y="80" width="200" height="40" rx="8" fill="#8b5cf6" />
        <text x="300" y="105" textAnchor="middle" className="fill-white text-sm font-medium">API Route Next.js</text>

        {/* Flechas divididas */}
        <line x1="250" y1="120" x2="120" y2="160" stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrow2)" />
        <line x1="350" y1="120" x2="480" y2="160" stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrow2)" />

        {/* Agente Sin Memoria */}
        <rect x="30" y="160" width="180" height="120" rx="8" fill="#ef4444" fillOpacity="0.1" stroke="#ef4444" strokeWidth="2" />
        <text x="120" y="185" textAnchor="middle" className="fill-red-600 dark:fill-red-400 text-sm font-medium">Agente Sin Memoria</text>
        <text x="120" y="210" textAnchor="middle" className="fill-gray-600 dark:fill-gray-400 text-xs">Llamada directa al LLM</text>
        <text x="120" y="230" textAnchor="middle" className="fill-gray-600 dark:fill-gray-400 text-xs">Sin recuperación de contexto</text>
        <text x="120" y="250" textAnchor="middle" className="fill-gray-600 dark:fill-gray-400 text-xs">Respuestas sin estado</text>

        {/* Agente Con KG */}
        <rect x="390" y="160" width="180" height="120" rx="8" fill="#22c55e" fillOpacity="0.1" stroke="#22c55e" strokeWidth="2" />
        <text x="480" y="185" textAnchor="middle" className="fill-green-600 dark:fill-green-400 text-sm font-medium">Agente Con KG</text>
        <text x="480" y="210" textAnchor="middle" className="fill-gray-600 dark:fill-gray-400 text-xs">1. Extrae entidades</text>
        <text x="480" y="230" textAnchor="middle" className="fill-gray-600 dark:fill-gray-400 text-xs">2. Guarda en grafo</text>
        <text x="480" y="250" textAnchor="middle" className="fill-gray-600 dark:fill-gray-400 text-xs">3. Recupera contexto</text>
        <text x="480" y="270" textAnchor="middle" className="fill-gray-600 dark:fill-gray-400 text-xs">4. LLM con memoria</text>

        {/* Knowledge Graph */}
        <rect x="390" y="300" width="180" height="50" rx="8" fill="#8b5cf6" />
        <text x="480" y="330" textAnchor="middle" className="fill-white text-sm font-medium">Knowledge Graph</text>
        <line x1="480" y1="280" x2="480" y2="300" stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrow2)" />

        {/* LLM */}
        <rect x="210" y="300" width="80" height="50" rx="8" fill="#f59e0b" />
        <text x="250" y="330" textAnchor="middle" className="fill-white text-sm font-medium">LLM</text>
        <line x1="120" y1="280" x2="210" y2="310" stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrow2)" />
        <line x1="390" y1="270" x2="290" y2="310" stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrow2)" />

        {/* PostgreSQL */}
        <rect x="30" y="300" width="120" height="50" rx="8" fill="#0ea5e9" />
        <text x="90" y="320" textAnchor="middle" className="fill-white text-xs font-medium">PostgreSQL</text>
        <text x="90" y="335" textAnchor="middle" className="fill-white text-xs">+ Apache AGE</text>
        <line x1="180" y1="350" x2="390" y2="350" stroke="#6b7280" strokeWidth="2" strokeDasharray="4" />

        <defs>
          <marker id="arrow2" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#6b7280" />
          </marker>
        </defs>
      </svg>
    </div>
  );
}

function EvaluationFlowDiagram() {
  return (
    <div className="my-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
      <div className="flex flex-col md:flex-row items-center justify-around gap-4">
        {[
          { step: '1', title: 'Cargar Dataset', desc: 'Mensajes + Preguntas', color: 'bg-blue-500' },
          { step: '2', title: 'Ejecutar Agentes', desc: 'Ambos procesan mensajes', color: 'bg-purple-500' },
          { step: '3', title: 'Hacer Preguntas', desc: 'Misma Q a ambos', color: 'bg-amber-500' },
          { step: '4', title: 'Evaluar con LLM', desc: 'Puntúa respuestas', color: 'bg-green-500' },
        ].map((item, i) => (
          <div key={i} className="flex flex-col items-center">
            <div className={`w-12 h-12 rounded-full ${item.color} flex items-center justify-center text-white text-lg font-bold`}>
              {item.step}
            </div>
            <div className="mt-2 text-center">
              <div className="font-medium text-gray-900 dark:text-white text-sm">{item.title}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{item.desc}</div>
            </div>
            {i < 3 && <div className="hidden md:block text-2xl text-gray-400 absolute" style={{ marginLeft: '120px' }}>→</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function MetricsVisualization() {
  return (
    <div className="my-6 grid grid-cols-2 md:grid-cols-4 gap-4">
      {[
        { name: 'Precisión', desc: 'Exactitud factual', icon: '🎯', example: '¿Los hechos son correctos?' },
        { name: 'Completitud', desc: 'Cobertura de info', icon: '📋', example: '¿Incluye todos los detalles?' },
        { name: 'Relevancia', desc: 'Respuesta al tema', icon: '🔗', example: '¿Responde la pregunta?' },
        { name: 'Alucinación', desc: 'Contenido inventado', icon: '👻', example: '¿Nada fabricado?' },
      ].map((metric) => (
        <Card key={metric.name} className="text-center p-4">
          <div className="text-3xl mb-2">{metric.icon}</div>
          <div className="font-medium text-gray-900 dark:text-white">{metric.name}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{metric.desc}</div>
          <div className="text-xs text-blue-600 dark:text-blue-400 mt-2 italic">{metric.example}</div>
        </Card>
      ))}
    </div>
  );
}

function TechStackGrid() {
  const stack = [
    { name: 'Next.js 15', category: 'Frontend', icon: '▲' },
    { name: 'TypeScript', category: 'Lenguaje', icon: 'TS' },
    { name: 'Tailwind CSS', category: 'Estilos', icon: '🎨' },
    { name: 'PostgreSQL', category: 'Base de Datos', icon: '🐘' },
    { name: 'Apache AGE', category: 'Grafo DB', icon: '🕸️' },
    { name: 'Vercel AI SDK', category: 'Integración AI', icon: '🤖' },
    { name: 'Drizzle ORM', category: 'Capa de Datos', icon: '💧' },
    { name: 'Zod', category: 'Validación', icon: '✓' },
  ];

  return (
    <div className="my-6 grid grid-cols-2 md:grid-cols-4 gap-3">
      {stack.map((tech) => (
        <div key={tech.name} className="flex items-center gap-3 p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
          <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center text-lg">
            {tech.icon}
          </div>
          <div>
            <div className="font-medium text-gray-900 dark:text-white text-sm">{tech.name}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">{tech.category}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AIProvidersGrid() {
  const providers = [
    { name: 'Ollama', desc: 'Local, gratis, privado', badge: 'Local' },
    { name: 'OpenAI', desc: 'GPT-4, GPT-3.5', badge: 'Cloud' },
    { name: 'Anthropic', desc: 'Modelos Claude', badge: 'Cloud' },
    { name: 'Google', desc: 'Modelos Gemini', badge: 'Cloud' },
    { name: 'Groq', desc: 'Inferencia rápida', badge: 'Cloud' },
    { name: 'Fireworks', desc: 'Modelos open source', badge: 'Cloud' },
  ];

  return (
    <div className="my-6 grid grid-cols-2 md:grid-cols-3 gap-3">
      {providers.map((provider) => (
        <div key={provider.name} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
          <div className="flex items-center justify-between mb-1">
            <span className="font-medium text-gray-900 dark:text-white">{provider.name}</span>
            <Badge variant={provider.badge === 'Local' ? 'success' : 'info'} size="sm">{provider.badge}</Badge>
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">{provider.desc}</div>
        </div>
      ))}
    </div>
  );
}

function EntityExtractionDiagram() {
  return (
    <div className="my-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
      <div className="flex flex-col gap-4">
        {/* Texto de entrada */}
        <div className="p-4 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Entrada del Usuario</div>
          <p className="text-gray-700 dark:text-gray-300">
            &quot;Soy <span className="bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-1 rounded">Martín</span>,
            trabajo en <span className="bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 px-1 rounded">Anthropic</span> y
            vivo en <span className="bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 px-1 rounded">San Francisco</span>.
            Estoy construyendo una <span className="bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 px-1 rounded">App de Knowledge Graph</span> usando
            <span className="bg-cyan-100 dark:bg-cyan-900/50 text-cyan-700 dark:text-cyan-300 px-1 rounded">Next.js</span>.&quot;
          </p>
        </div>

        {/* Flecha */}
        <div className="flex justify-center">
          <div className="flex flex-col items-center">
            <svg width="40" height="40" viewBox="0 0 40 40" className="text-purple-500">
              <path d="M20 5 L20 30 M12 22 L20 30 L28 22" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">Extracción con LLM</span>
          </div>
        </div>

        {/* Entidades extraídas */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          <div className="p-3 bg-blue-100 dark:bg-blue-900/50 rounded-lg text-center">
            <div className="text-xs text-blue-600 dark:text-blue-400">Persona</div>
            <div className="font-medium text-blue-800 dark:text-blue-200">Martín</div>
          </div>
          <div className="p-3 bg-green-100 dark:bg-green-900/50 rounded-lg text-center">
            <div className="text-xs text-green-600 dark:text-green-400">Empresa</div>
            <div className="font-medium text-green-800 dark:text-green-200">Anthropic</div>
          </div>
          <div className="p-3 bg-amber-100 dark:bg-amber-900/50 rounded-lg text-center">
            <div className="text-xs text-amber-600 dark:text-amber-400">Ubicación</div>
            <div className="font-medium text-amber-800 dark:text-amber-200">San Francisco</div>
          </div>
          <div className="p-3 bg-purple-100 dark:bg-purple-900/50 rounded-lg text-center">
            <div className="text-xs text-purple-600 dark:text-purple-400">Proyecto</div>
            <div className="font-medium text-purple-800 dark:text-purple-200">KG App</div>
          </div>
          <div className="p-3 bg-cyan-100 dark:bg-cyan-900/50 rounded-lg text-center">
            <div className="text-xs text-cyan-600 dark:text-cyan-400">Tecnología</div>
            <div className="font-medium text-cyan-800 dark:text-cyan-200">Next.js</div>
          </div>
        </div>

        {/* Flecha */}
        <div className="flex justify-center">
          <div className="flex flex-col items-center">
            <svg width="40" height="40" viewBox="0 0 40 40" className="text-purple-500">
              <path d="M20 5 L20 30 M12 22 L20 30 L28 22" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">Guardar + Vincular</span>
          </div>
        </div>

        {/* Relaciones */}
        <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
          <div className="text-xs text-purple-600 dark:text-purple-400 mb-2">Relaciones Creadas</div>
          <div className="flex flex-wrap gap-2">
            {[
              'Martín → trabaja_en → Anthropic',
              'Martín → vive_en → San Francisco',
              'Martín → trabaja_en → KG App',
              'KG App → usa → Next.js',
            ].map((rel) => (
              <span key={rel} className="px-2 py-1 bg-white dark:bg-gray-800 rounded text-xs font-mono text-gray-700 dark:text-gray-300">
                {rel}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ComparisonResultsDiagram() {
  return (
    <div className="my-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Agente Sin Memoria */}
        <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
              <span className="text-white text-sm">🤖</span>
            </div>
            <div>
              <div className="font-medium text-red-800 dark:text-red-200">Agente Sin Memoria</div>
              <div className="text-xs text-red-600 dark:text-red-400">Baseline de comparación</div>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-400">Recall de Memoria</span>
                <span className="text-red-600 dark:text-red-400 font-medium">0-20%</span>
              </div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full" style={{ width: '10%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-400">Calidad de Respuesta</span>
                <span className="text-red-600 dark:text-red-400 font-medium">2-4/10</span>
              </div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full" style={{ width: '30%' }}></div>
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-600 dark:text-gray-400 italic">
            &quot;No tengo información sobre eso&quot; - Honesto pero inútil
          </p>
        </div>

        {/* Agente Con KG */}
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
              <span className="text-white text-sm">🧠</span>
            </div>
            <div>
              <div className="font-medium text-green-800 dark:text-green-200">Agente Con KG</div>
              <div className="text-xs text-green-600 dark:text-green-400">Mejorado con memoria</div>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-400">Recall de Memoria</span>
                <span className="text-green-600 dark:text-green-400 font-medium">60-90%</span>
              </div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full" style={{ width: '75%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-400">Calidad de Respuesta</span>
                <span className="text-green-600 dark:text-green-400 font-medium">7-9/10</span>
              </div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full" style={{ width: '80%' }}></div>
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-600 dark:text-gray-400 italic">
            &quot;Según nuestra conversación, sos Martín de Buenos Aires!&quot; - Útil y preciso
          </p>
        </div>
      </div>
      <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
        <span className="text-blue-700 dark:text-blue-300 font-medium">Mejora Esperada: </span>
        <span className="text-blue-600 dark:text-blue-400">+50-70% en Recall de Memoria</span>
      </div>
    </div>
  );
}

// Secciones de conceptos
const concepts = {
  intro: {
    title: 'Cómo Hacer que tu Agente No Se Olvide de Nada',
    icon: '🧠',
    content: `Los **Large Language Models (LLMs)** como GPT-4, Claude o Llama tienen una limitación fundamental: **se olvidan de todo** cuando termina la sesión o se llena la ventana de contexto.

Esto es un problema grave cuando:
- El usuario comparte información personal que debería recordarse
- Las conversaciones se extienden por días o sesiones
- El contexto previo mejoraría las respuestas

En este tutorial exploramos las **diferentes estrategias de memoria** y por qué los **Knowledge Graphs** son la solución más completa para crear agentes que realmente recuerden.`,
  },
  memoryTypes: {
    title: 'Tipos de Memoria para LLMs',
    icon: '📚',
    diagram: <MemoryTypesDiagram />,
    content: `Antes de elegir una solución, entendamos las opciones disponibles:

**1. Context Window (Ventana de Contexto)**
La memoria "nativa" del LLM. Limitada a ~100k tokens y se pierde al cerrar la sesión.

**2. Memoria Semántica (RAG/Vectores)**
Usa embeddings para encontrar documentos "similares". Bueno para búsquedas, pero pierde precisión en hechos específicos y no preserva relaciones.

**3. Knowledge Graph (Grafo de Conocimiento)**
Almacena información como entidades y relaciones estructuradas. **Preciso, navegable y persistente**.`,
  },
  comparison: {
    title: 'Comparación de Estrategias',
    icon: '⚖️',
    diagram: <MemoryComparisonTable />,
    content: `**¿Por qué RAG no es suficiente?**

RAG funciona buscando "similitud semántica" - encuentra textos parecidos. Pero cuando preguntás "¿dónde trabaja el amigo de Juan?", necesitás:
1. Encontrar a Juan
2. Encontrar sus amigos
3. Para cada amigo, encontrar dónde trabaja

Esto es **razonamiento multi-hop** - imposible con vectores, natural con grafos.

**El Knowledge Graph gana cuando necesitás:**
- Hechos exactos ("¿cuál es mi email?")
- Relaciones ("¿quiénes son mis compañeros?")
- Razonamiento ("¿qué tecnologías usa mi equipo?")`,
  },
  problem: {
    title: 'El Problema en Acción',
    icon: '🎯',
    diagram: <MemoryProblemDiagram />,
    content: `Mirá la diferencia en la práctica. En la **Sesión 1**, el usuario dice su nombre. En la **Sesión 2**, pregunta cómo se llama.

**Sin memoria**: El agente honestamente dice que no sabe.
**Con KG**: El agente recupera el hecho del grafo y responde correctamente.

La diferencia no es solo técnica - es la diferencia entre un asistente útil y uno frustrante.`,
  },
  knowledgeGraph: {
    title: '¿Qué es un Knowledge Graph?',
    icon: '🕸️',
    diagram: <KnowledgeGraphDiagram />,
    content: `Un **Knowledge Graph** almacena información como una red de entidades conectadas - perfecto para representar relaciones entre personas, lugares, proyectos y conceptos.

**Componentes Clave:**
- **Nodos**: Entidades como Persona, Proyecto, Tecnología, Ubicación
- **Edges (Aristas)**: Relaciones como "trabaja_en", "vive_en", "usa"
- **Propiedades**: Atributos en nodos (nombre, fecha, descripción)

**¿Por qué Grafo en vez de Vector DB?**
- Preserva relaciones estructurales explícitas
- Permite razonamiento multi-hop (amigo de amigo)
- Perfecto para recall preciso de hechos`,
  },
  extraction: {
    title: 'Extracción de Entidades con LLMs',
    icon: '🔍',
    diagram: <EntityExtractionDiagram />,
    content: `La **Extracción de Entidades** convierte lenguaje natural en datos estructurados para el grafo.

El LLM identifica entidades (personas, lugares, proyectos, tecnologías) y sus relaciones del texto conversacional. Usamos **schemas Zod** con el Vercel AI SDK para outputs estructurados confiables.`,
  },
  architecture: {
    title: 'Arquitectura del Sistema',
    icon: '🏗️',
    diagram: <ArchitectureDiagram />,
    content: `El sistema ejecuta **dos agentes en paralelo** para demostrar el valor de la memoria:

**Agente Sin Memoria** (Rojo):
- Sin estado, solo ve el mensaje actual
- No puede recordar información previa
- Sirve como baseline

**Agente Con KG** (Verde):
- Extrae entidades de cada mensaje
- Las almacena en el knowledge graph
- Recupera contexto al responder`,
  },
  expectedResults: {
    title: 'Resultados Esperados',
    icon: '📈',
    diagram: <ComparisonResultsDiagram />,
    content: `Al comparar ambos agentes en tareas de recall de memoria, esperamos ver:

**Agente Sin Memoria**: No puede recordar información previa, responde honestamente con "No sé".

**Agente Con KG**: Recupera hechos almacenados del grafo, proporcionando respuestas precisas y útiles.

La mejora es más dramática para preguntas sobre información personal, relaciones y detalles de proyectos compartidos anteriormente en la conversación.`,
  },
  evaluation: {
    title: 'Evaluación con LLM-as-Judge',
    icon: '📊',
    diagram: <EvaluationFlowDiagram />,
    content: `Usamos un sistema **LLM-as-Judge** para puntuar las respuestas de los agentes objetivamente.

**Proceso:**
1. Cargar un dataset con mensajes y preguntas de evaluación
2. Ambos agentes procesan la misma conversación
3. Hacemos las mismas preguntas de recall a ambos agentes
4. Un LLM separado (el "juez") puntúa cada respuesta

El juez evalúa cuatro dimensiones, cada una de 0-10:`,
  },
  metrics: {
    title: 'Entendiendo las Métricas',
    icon: '📏',
    diagram: <MetricsVisualization />,
    content: `**Memory Recall Rate**: % de preguntas respondidas correctamente (score >= 6/10)

**Response Quality**: Promedio de precisión, completitud y relevancia

**Hallucination Rate**: % de respuestas con información inventada (score < 6/10)

Mayor recall y calidad = mejor. Menor alucinación = mejor.`,
  },
  techStack: {
    title: 'Stack Tecnológico',
    icon: '🛠️',
    diagram: <TechStackGrid />,
    content: `Construido con tecnologías modernas y listas para producción:`,
  },
  providers: {
    title: 'Soporte de Proveedores AI',
    icon: '🤖',
    diagram: <AIProvidersGrid />,
    content: `Soporta múltiples proveedores AI - usá modelos locales para desarrollo, modelos cloud para producción:`,
  },
  workflow: {
    title: 'Usando la Aplicación',
    icon: '🚀',
    content: `**Paso 1: Configuración (/settings)**
Configurá tu proveedor AI y probá la conexión.

**Paso 2: Chat (/chat)**
Chateá con el agente y observá cómo el grafo crece en tiempo real.

**Paso 3: Demo (/demo)**
Ejecutá la demo de vista dividida para ver ambos agentes responder a los mismos mensajes.

**Paso 4: Evaluación (/evaluation)**
Corré evaluaciones automatizadas con puntuación LLM-as-Judge. Compará tasas de recall y calidad de respuesta.

**Paso 5: Grafo (/graph)**
Explorá la visualización completa del knowledge graph.`,
  },
};

// Componente de sección
function ConceptSection({ id, title, icon, content, diagram }: {
  id: string;
  title: string;
  icon: string;
  content: string;
  diagram?: React.ReactNode;
}) {
  return (
    <Card id={id} variant="bordered" className="scroll-mt-24">
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <span className="text-3xl">{icon}</span>
          <span>{title}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {diagram}
        <div className="prose prose-gray dark:prose-invert max-w-none">
          {content.split('\n\n').map((paragraph, i) => {
            if (paragraph.trim().startsWith('```')) {
              const lines = paragraph.trim().split('\n');
              const lang = lines[0].replace('```', '');
              const code = lines.slice(1, -1).join('\n');
              return (
                <pre key={i} className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 overflow-x-auto text-sm font-mono">
                  <code className={`language-${lang}`}>{code}</code>
                </pre>
              );
            }

            const formatted = paragraph
              .replace(/\*\*([^*]+)\*\*/g, '<strong class="text-gray-900 dark:text-white">$1</strong>')
              .replace(/`([^`]+)`/g, '<code class="bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm font-mono text-pink-600 dark:text-pink-400">$1</code>');

            return (
              <p
                key={i}
                className="text-gray-600 dark:text-gray-300 mb-4 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: formatted }}
              />
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function TableOfContents() {
  const sections = Object.entries(concepts).map(([key, { title, icon }]) => ({
    id: key,
    title,
    icon,
  }));

  return (
    <Card variant="elevated" className="sticky top-4">
      <CardHeader>
        <CardTitle className="text-lg">Contenidos</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <nav>
          {sections.map(({ id, title, icon }) => (
            <a
              key={id}
              href={`#${id}`}
              className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors border-b border-gray-100 dark:border-gray-800 last:border-0"
            >
              <span>{icon}</span>
              <span className="truncate">{title}</span>
            </a>
          ))}
        </nav>
      </CardContent>
    </Card>
  );
}

export default function ConceptsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-black">
      {/* Header */}
      <div className="relative overflow-hidden border-b border-gray-200 dark:border-gray-800">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <Badge variant="info" size="lg" className="mb-4">
                Guía Interactiva de Aprendizaje
              </Badge>
              <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
                Memoria con Knowledge Graph para AI
              </h1>
              <p className="mt-4 max-w-2xl text-lg text-gray-600 dark:text-gray-300">
                Aprendé cómo darle a tu agente AI memoria persistente usando grafos de conocimiento.
                Explicaciones visuales y diagramas interactivos incluidos.
              </p>
            </div>
            <Link href="/">
              <Button variant="outline">Volver al Inicio</Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Contenido Principal */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-4">
          {/* Sidebar */}
          <div className="hidden lg:block">
            <TableOfContents />
          </div>

          {/* Contenido */}
          <div className="lg:col-span-3 space-y-8">
            {Object.entries(concepts).map(([key, section]) => (
              <ConceptSection
                key={key}
                id={key}
                title={section.title}
                icon={section.icon}
                content={section.content}
                diagram={'diagram' in section ? section.diagram : undefined}
              />
            ))}

            {/* CTA */}
            <Card variant="bordered" className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
              <CardContent className="p-8 text-center">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                  ¿Listo para Verlo en Acción?
                </h2>
                <p className="text-gray-600 dark:text-gray-300 mb-6 max-w-xl mx-auto">
                  Ahora que entendés los conceptos, probá el chat interactivo para ver
                  la memoria con knowledge graph funcionando en tiempo real.
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <Link href="/chat">
                    <Button size="lg">Ir al Chat</Button>
                  </Link>
                  <Link href="/demo">
                    <Button variant="outline" size="lg">Ver Demo Comparativa</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-16 border-t border-gray-200 dark:border-gray-800">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            <p>Sistema de Comparación de Agentes con Memoria</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
