'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Button } from '@/components/ui';

// ==================== Diagrams ====================

function ParadigmShiftDiagram() {
  return (
    <div className="my-6 p-6 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Vector RAG */}
        <div className="p-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg border-2 border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-2xl">📊</span>
            </div>
            <div>
              <h3 className="font-bold text-blue-800 dark:text-blue-200 text-lg">Vector RAG</h3>
              <p className="text-xs text-blue-600 dark:text-blue-400">Chunks + Embeddings</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <span className="text-blue-500">•</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">Segmenta documentos en chunks</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-blue-500">•</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">Vectoriza con embeddings</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-blue-500">•</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">Busca por similitud coseno</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-blue-500">•</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">Top-K retrieval lineal</span>
            </div>
          </div>
          <div className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/40 rounded">
            <p className="text-xs text-blue-700 dark:text-blue-300 italic">
              &quot;Encontrá los chunks más parecidos a mi pregunta&quot;
            </p>
          </div>
        </div>

        {/* GraphRAG */}
        <div className="p-6 bg-green-50 dark:bg-green-900/20 rounded-lg border-2 border-green-200 dark:border-green-800">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-2xl">🕸️</span>
            </div>
            <div>
              <h3 className="font-bold text-green-800 dark:text-green-200 text-lg">GraphRAG</h3>
              <p className="text-xs text-green-600 dark:text-green-400">Entidades + Relaciones</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <span className="text-green-500">•</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">Extrae entidades y relaciones</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500">•</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">Construye un grafo de conocimiento</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500">•</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">Navega relaciones multi-hop</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500">•</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">Retrieval semántico + estructural</span>
            </div>
          </div>
          <div className="mt-4 p-3 bg-green-100 dark:bg-green-900/40 rounded">
            <p className="text-xs text-green-700 dark:text-green-300 italic">
              &quot;Navegá las conexiones desde mi pregunta&quot;
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ArchitectureComparisonDiagram() {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gray-100 dark:bg-gray-800">
            <th className="p-4 text-left font-semibold text-gray-700 dark:text-gray-300 border-b-2 border-gray-300 dark:border-gray-600">Dimensión</th>
            <th className="p-4 text-center font-semibold text-blue-600 dark:text-blue-400 border-b-2 border-blue-300 dark:border-blue-600">Vector RAG</th>
            <th className="p-4 text-center font-semibold text-green-600 dark:text-green-400 border-b-2 border-green-300 dark:border-green-600">GraphRAG</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
          <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
            <td className="p-4 font-medium text-gray-700 dark:text-gray-300">Estructura de datos</td>
            <td className="p-4 text-center text-gray-600 dark:text-gray-400">Vectores densos (embeddings)</td>
            <td className="p-4 text-center text-gray-600 dark:text-gray-400">Nodos, aristas, propiedades</td>
          </tr>
          <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
            <td className="p-4 font-medium text-gray-700 dark:text-gray-300">Tipo de retrieval</td>
            <td className="p-4 text-center text-gray-600 dark:text-gray-400">Similitud semántica</td>
            <td className="p-4 text-center text-gray-600 dark:text-gray-400">Traversal + semántico</td>
          </tr>
          <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
            <td className="p-4 font-medium text-gray-700 dark:text-gray-300">Razonamiento multi-hop</td>
            <td className="p-4 text-center"><span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded text-xs">Limitado</span></td>
            <td className="p-4 text-center"><span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded text-xs">Nativo</span></td>
          </tr>
          <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
            <td className="p-4 font-medium text-gray-700 dark:text-gray-300">Explicabilidad</td>
            <td className="p-4 text-center"><span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 rounded text-xs">Baja</span></td>
            <td className="p-4 text-center"><span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded text-xs">Alta</span></td>
          </tr>
          <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
            <td className="p-4 font-medium text-gray-700 dark:text-gray-300">Actualización</td>
            <td className="p-4 text-center text-gray-600 dark:text-gray-400">Re-embed chunk afectado</td>
            <td className="p-4 text-center text-gray-600 dark:text-gray-400">Mutación local de nodo/arista</td>
          </tr>
          <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
            <td className="p-4 font-medium text-gray-700 dark:text-gray-300">Complejidad inicial</td>
            <td className="p-4 text-center"><span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded text-xs">Baja</span></td>
            <td className="p-4 text-center"><span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 rounded text-xs">Media-Alta</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function TradeoffsDiagram() {
  return (
    <div className="my-6 grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* CAPEX */}
      <Card className="border-2 border-amber-200 dark:border-amber-800">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-lg">💰</span>
            </div>
            <h3 className="font-bold text-amber-800 dark:text-amber-200">CAPEX</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Vector RAG</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <div className="w-3 h-3 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                <div className="w-3 h-3 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">GraphRAG</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            GraphRAG requiere más tokens LLM para extracción inicial de entidades/relaciones
          </p>
        </CardContent>
      </Card>

      {/* OPEX */}
      <Card className="border-2 border-blue-200 dark:border-blue-800">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-lg">⚡</span>
            </div>
            <h3 className="font-bold text-blue-800 dark:text-blue-200">OPEX</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Vector RAG</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <div className="w-3 h-3 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">GraphRAG</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <div className="w-3 h-3 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                <div className="w-3 h-3 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            Retrieval en grafo puede ser más eficiente para queries complejas
          </p>
        </CardContent>
      </Card>

      {/* Latencia */}
      <Card className="border-2 border-purple-200 dark:border-purple-800">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-lg">⏱️</span>
            </div>
            <h3 className="font-bold text-purple-800 dark:text-purple-200">Latencia</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Vector RAG</span>
              <span className="text-sm font-mono text-green-600 dark:text-green-400">~100-300ms</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">GraphRAG</span>
              <span className="text-sm font-mono text-amber-600 dark:text-amber-400">~200-500ms</span>
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            El traversal de grafo agrega latencia pero mejora precisión
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function TechEcosystemDiagram() {
  const categories = [
    {
      title: 'Graph Databases',
      color: 'bg-blue-500',
      items: [
        { name: 'Neo4j', desc: 'Líder del mercado, Cypher query language' },
        { name: 'FalkorDB', desc: 'Redis-compatible, ultra-rápido' },
        { name: 'Memgraph', desc: 'In-memory, streaming analytics' },
        { name: 'Apache AGE', desc: 'PostgreSQL extension, SQL + Cypher' },
      ],
    },
    {
      title: 'Frameworks RAG',
      color: 'bg-green-500',
      items: [
        { name: 'LangChain', desc: 'GraphCypherQAChain, neo4j_vector' },
        { name: 'LlamaIndex', desc: 'KnowledgeGraphIndex, GraphRAGRetriever' },
        { name: 'LightRAG', desc: 'Lightweight, dual-level retrieval' },
        { name: 'Microsoft GraphRAG', desc: 'Community detection, global queries' },
      ],
    },
    {
      title: 'Híbridos',
      color: 'bg-purple-500',
      items: [
        { name: 'Neo4j + Vector', desc: 'Índices vectoriales nativos en nodos' },
        { name: 'Weaviate + Graph', desc: 'Referencias cruzadas en schema' },
        { name: 'LazyGraphRAG', desc: 'Construye grafo on-demand' },
      ],
    },
  ];

  return (
    <div className="my-6 space-y-6">
      {categories.map((category) => (
        <div key={category.title} className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-3 h-3 ${category.color} rounded-full`}></div>
            <h3 className="font-semibold text-gray-900 dark:text-white">{category.title}</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {category.items.map((item) => (
              <div key={item.name} className="flex items-start gap-3 p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className={`w-2 h-2 ${category.color} rounded-full mt-1.5 flex-shrink-0`}></div>
                <div>
                  <span className="font-medium text-gray-900 dark:text-white text-sm">{item.name}</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function UseCasesDiagram() {
  const useCases = [
    {
      industry: 'Legal',
      icon: '⚖️',
      color: 'border-amber-500',
      scenario: 'Análisis de contratos y jurisprudencia',
      graphAdvantage: 'Conexiones entre cláusulas, precedentes y entidades legales',
      example: 'Encontrar todos los contratos donde el proveedor X haya tenido disputas con la cláusula Y',
    },
    {
      industry: 'Medicina',
      icon: '🏥',
      color: 'border-green-500',
      scenario: 'Asistentes de diagnóstico clínico',
      graphAdvantage: 'Relaciones entre síntomas, condiciones, medicamentos e interacciones',
      example: 'Verificar interacciones medicamentosas para un paciente con múltiples condiciones',
    },
    {
      industry: 'Ecología',
      icon: '🌿',
      color: 'border-emerald-500',
      scenario: 'Monitoreo de biodiversidad',
      graphAdvantage: 'Cadenas tróficas, hábitats y dependencias entre especies',
      example: 'Predecir impacto en el ecosistema si desaparece una especie clave',
    },
    {
      industry: 'AIOps',
      icon: '🖥️',
      color: 'border-blue-500',
      scenario: 'Análisis de causa raíz en infraestructura',
      graphAdvantage: 'Topología de servicios, dependencias y propagación de fallos',
      example: 'Trazar el origen de una latencia anómala a través de microservicios',
    },
  ];

  return (
    <div className="my-6 grid grid-cols-1 md:grid-cols-2 gap-6">
      {useCases.map((useCase) => (
        <Card key={useCase.industry} className={`border-l-4 ${useCase.color}`}>
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">{useCase.icon}</span>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">{useCase.industry}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">{useCase.scenario}</p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <span className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase">Ventaja del Grafo</span>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{useCase.graphAdvantage}</p>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded">
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase">Ejemplo</span>
                <p className="text-sm text-gray-700 dark:text-gray-300 mt-1 italic">&quot;{useCase.example}&quot;</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function BenchmarksDiagram() {
  return (
    <div className="my-6 p-6 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
      <h3 className="font-semibold text-gray-900 dark:text-white mb-4 text-center">LazyGraphRAG vs Vector RAG (Benchmarks Publicados)</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Multi-hop Q&A */}
        <div className="p-4 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Multi-hop Q&A Accuracy</h4>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-400">Vector RAG</span>
                <span className="font-mono text-blue-600 dark:text-blue-400">58%</span>
              </div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: '58%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-400">GraphRAG</span>
                <span className="font-mono text-green-600 dark:text-green-400">82%</span>
              </div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: '82%' }}></div>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 text-center">+41% mejora en preguntas que requieren múltiples saltos</p>
        </div>

        {/* Costos */}
        <div className="p-4 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Costo por Query (Indexación amortizada)</h4>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-400">MS GraphRAG Full</span>
                <span className="font-mono text-red-600 dark:text-red-400">$1.15</span>
              </div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full transition-all duration-500" style={{ width: '100%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600 dark:text-gray-400">LazyGraphRAG</span>
                <span className="font-mono text-green-600 dark:text-green-400">$0.05</span>
              </div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: '4%' }}></div>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 text-center">LazyGraphRAG: construye grafo on-demand, 23x más barato</p>
        </div>
      </div>
    </div>
  );
}

function HybridPatternsDiagram() {
  return (
    <div className="my-6 p-6 bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20 rounded-xl">
      <h3 className="font-semibold text-gray-900 dark:text-white mb-6 text-center">Patrones Híbridos: Lo Mejor de Ambos Mundos</h3>
      <div className="flex flex-col md:flex-row items-center justify-center gap-6">
        {/* Vector */}
        <div className="w-full md:w-1/3 p-4 bg-blue-100 dark:bg-blue-900/40 rounded-lg text-center">
          <span className="text-3xl">📊</span>
          <h4 className="font-semibold text-blue-800 dark:text-blue-200 mt-2">Vector Index</h4>
          <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Búsqueda semántica inicial</p>
        </div>

        {/* + */}
        <div className="text-3xl font-bold text-gray-400">+</div>

        {/* Graph */}
        <div className="w-full md:w-1/3 p-4 bg-green-100 dark:bg-green-900/40 rounded-lg text-center">
          <span className="text-3xl">🕸️</span>
          <h4 className="font-semibold text-green-800 dark:text-green-200 mt-2">Graph Traversal</h4>
          <p className="text-xs text-green-600 dark:text-green-400 mt-1">Expansión de contexto</p>
        </div>

        {/* = */}
        <div className="text-3xl font-bold text-gray-400">=</div>

        {/* Result */}
        <div className="w-full md:w-1/3 p-4 bg-purple-100 dark:bg-purple-900/40 rounded-lg text-center">
          <span className="text-3xl">🎯</span>
          <h4 className="font-semibold text-purple-800 dark:text-purple-200 mt-2">Contexto Óptimo</h4>
          <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">Precisión + Relaciones</p>
        </div>
      </div>
      <div className="mt-6 p-4 bg-white dark:bg-gray-900 rounded-lg">
        <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
          <strong>Workflow:</strong> Query → Vector search → Identifica entidades → Graph expansion →
          Reranking → LLM genera respuesta con trazabilidad
        </p>
      </div>
    </div>
  );
}

function ImplementationChecklistDiagram() {
  const phases = [
    {
      phase: 'Fase 1: Análisis',
      items: [
        'Definir tipos de entidades del dominio',
        'Mapear relaciones esperadas',
        'Identificar queries multi-hop requeridas',
        'Evaluar volumen de datos y frecuencia de actualización',
      ],
    },
    {
      phase: 'Fase 2: Diseño',
      items: [
        'Elegir graph database (Neo4j, FalkorDB, AGE)',
        'Diseñar ontología/schema del grafo',
        'Definir pipeline de extracción de entidades',
        'Planificar estrategia híbrida si aplica',
      ],
    },
    {
      phase: 'Fase 3: Implementación',
      items: [
        'Configurar LLM para extracción estructurada',
        'Implementar resolución de entidades',
        'Construir queries de retrieval',
        'Integrar con framework RAG existente',
      ],
    },
    {
      phase: 'Fase 4: Evaluación',
      items: [
        'Benchmark con dataset de preguntas multi-hop',
        'Medir precision/recall vs baseline',
        'Monitorear costos y latencia',
        'Iterar sobre ontología según resultados',
      ],
    },
  ];

  return (
    <div className="my-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {phases.map((phase, idx) => (
        <div key={phase.phase} className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
              {idx + 1}
            </div>
            <h4 className="font-semibold text-gray-900 dark:text-white text-sm">{phase.phase}</h4>
          </div>
          <ul className="space-y-2">
            {phase.items.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-green-500 mt-0.5">✓</span>
                <span className="text-xs text-gray-600 dark:text-gray-400">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function DecisionTreeDiagram() {
  return (
    <div className="my-6 p-6 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
      <h3 className="font-semibold text-gray-900 dark:text-white mb-6 text-center">Árbol de Decisión: ¿GraphRAG es para vos?</h3>
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm">?</div>
          <p className="text-gray-700 dark:text-gray-300">¿Tus queries requieren conectar información de múltiples documentos?</p>
        </div>
        <div className="ml-12 flex gap-4">
          <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg flex-1">
            <span className="text-green-600 dark:text-green-400 font-semibold">SÍ →</span>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">GraphRAG te beneficia</p>
          </div>
          <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg flex-1">
            <span className="text-gray-600 dark:text-gray-400 font-semibold">NO →</span>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Vector RAG probablemente suficiente</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm">?</div>
          <p className="text-gray-700 dark:text-gray-300">¿Necesitás explicar el razonamiento detrás de las respuestas?</p>
        </div>
        <div className="ml-12 flex gap-4">
          <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg flex-1">
            <span className="text-green-600 dark:text-green-400 font-semibold">SÍ →</span>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">El grafo provee trazabilidad</p>
          </div>
          <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg flex-1">
            <span className="text-gray-600 dark:text-gray-400 font-semibold">NO →</span>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Embeddings más simples</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm">?</div>
          <p className="text-gray-700 dark:text-gray-300">¿Tu dominio tiene entidades y relaciones bien definidas?</p>
        </div>
        <div className="ml-12 flex gap-4">
          <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg flex-1">
            <span className="text-green-600 dark:text-green-400 font-semibold">SÍ →</span>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Ontología clara = mejor GraphRAG</p>
          </div>
          <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex-1">
            <span className="text-yellow-600 dark:text-yellow-400 font-semibold">PARCIAL →</span>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Considera enfoque híbrido</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== Content Sections ====================

const sections = [
  {
    id: 'paradigm-shift',
    title: 'Cambio de Paradigma: De Vectores a Grafos',
    icon: '🔄',
    diagram: <ParadigmShiftDiagram />,
    content: `El **Vector RAG tradicional** fragmenta documentos en chunks, los vectoriza con embeddings, y recupera los más "similares" a la query. Funciona bien para preguntas simples, pero tiene limitaciones fundamentales.

**GraphRAG** representa la información como una red de **entidades** (personas, lugares, conceptos) conectadas por **relaciones** semánticas. En lugar de buscar "textos parecidos", navega conexiones explícitas.

**La diferencia clave**: Cuando preguntás "¿Qué proyectos comparten tecnologías con el proyecto X?", Vector RAG busca chunks que mencionen a X. GraphRAG navega: X → usa → [tecnologías] ← usa ← [otros proyectos]. El razonamiento multi-hop es nativo.`,
  },
  {
    id: 'architecture',
    title: 'Comparación Arquitectónica',
    icon: '🏗️',
    diagram: <ArchitectureComparisonDiagram />,
    content: `Las diferencias arquitectónicas tienen implicaciones prácticas directas:

**Estructura de datos**: Los vectores son "opacos" - no sabés qué representa cada dimensión. Los grafos son explícitos y navegables.

**Actualización**: Re-vectorizar un documento grande es costoso. En un grafo, actualizás solo los nodos/aristas afectados.

**Explicabilidad**: ¿Por qué el sistema dio esa respuesta? Con vectores, es difícil de explicar. Con grafos, podés mostrar el camino: "Encontré que Juan trabaja en Anthropic, y Anthropic usa Python, por eso sé que Juan usa Python".`,
  },
  {
    id: 'tradeoffs',
    title: 'Análisis de Trade-offs',
    icon: '⚖️',
    diagram: <TradeoffsDiagram />,
    content: `Todo tiene un costo. GraphRAG no es gratis:

**CAPEX (Costo Inicial)**: Construir el grafo requiere extraer entidades y relaciones con LLMs. En el paper de Microsoft GraphRAG, indexar un corpus de 1M tokens costaba ~$100 USD vs ~$1 para vectores.

**OPEX (Costo Operativo)**: Una vez construido, queries sobre el grafo pueden ser más eficientes que búsquedas vectoriales repetidas, especialmente para queries complejas.

**Latencia**: El traversal de grafo agrega ~100-200ms adicionales vs vector search puro. Para aplicaciones real-time, hay que optimizar con caching y limitar profundidad de traversal.

**Complejidad de ingeniería**: Necesitás diseñar una ontología, manejar resolución de entidades, y mantener el schema del grafo. No es plug-and-play como vector RAG.`,
  },
  {
    id: 'ecosystem',
    title: 'Ecosistema Tecnológico',
    icon: '🛠️',
    diagram: <TechEcosystemDiagram />,
    content: `El ecosistema GraphRAG está madurando rápidamente:

**Graph Databases**: Neo4j lidera el mercado enterprise con Cypher y soporte vectorial nativo. FalkorDB (ex-RedisGraph) es ultra-rápido para casos real-time. Apache AGE permite usar grafos sobre PostgreSQL existente.

**Frameworks**: LangChain y LlamaIndex tienen integraciones nativas. LightRAG de Microsoft Research es interesante por su enfoque "dual-level" (entidades + comunidades).

**Tendencia**: Los sistemas híbridos (vector + graph) están ganando tracción. La idea es usar vectores para el retrieval inicial y grafos para expandir contexto.`,
  },
  {
    id: 'use-cases',
    title: 'Casos de Uso Reales',
    icon: '🎯',
    diagram: <UseCasesDiagram />,
    content: `GraphRAG brilla en dominios con entidades y relaciones estructuradas:

**Legal**: Contratos tienen partes, cláusulas que referencian otras cláusulas, y jurisprudencia que cita precedentes. Un grafo permite navegar estas conexiones para análisis de riesgo.

**Medicina**: Pacientes, síntomas, diagnósticos, tratamientos y medicamentos forman una red compleja. GraphRAG puede verificar interacciones y contraindicaciones navegando relaciones.

**Supply Chain**: Proveedores, productos, rutas logísticas y eventos de disrupción. Predecir impacto de un problema en la cadena requiere traversal de grafos.

**AIOps**: Servicios, dependencias, métricas y alertas. Root cause analysis es naturalmente un problema de navegación de grafos.`,
  },
  {
    id: 'benchmarks',
    title: 'Benchmarks y Resultados',
    icon: '📊',
    diagram: <BenchmarksDiagram />,
    content: `Los benchmarks publicados muestran mejoras significativas en tareas específicas:

**Multi-hop Q&A**: GraphRAG supera a Vector RAG por 20-40% en datasets que requieren conectar información de múltiples fuentes.

**Costos**: El enfoque "Lazy" (construir grafo on-demand durante query) reduce costos dramáticamente vs pre-construir el grafo completo.

**Calidad**: Para preguntas que requieren razonamiento sobre relaciones, GraphRAG reduce alucinaciones porque el contexto es más preciso.

**Caveat**: En preguntas simples de búsqueda factual, Vector RAG puede ser igual de bueno y más simple. GraphRAG no es universalmente mejor, es mejor para ciertos tipos de queries.`,
  },
  {
    id: 'hybrid',
    title: 'Patrones Híbridos',
    icon: '🔗',
    diagram: <HybridPatternsDiagram />,
    content: `La tendencia actual es combinar lo mejor de ambos mundos:

**Patrón 1: Vector → Graph**
Usá embeddings para encontrar entidades candidatas, luego expandí con traversal de grafo para obtener contexto relacionado.

**Patrón 2: Graph → Vector**
Navegá el grafo para identificar nodos relevantes, luego usá vector search sobre el contenido de esos nodos para encontrar los chunks más relevantes.

**Patrón 3: Parallel + Rerank**
Ejecutá ambos retrievers en paralelo y usá un reranker (LLM o cross-encoder) para fusionar y ordenar resultados.

**En esta aplicación**: Usamos un enfoque pragmático donde extraemos entidades a un grafo y lo consultamos para inyectar contexto estructurado en el prompt del LLM.`,
  },
  {
    id: 'implementation',
    title: 'Guía de Implementación',
    icon: '📋',
    diagram: <ImplementationChecklistDiagram />,
    content: `Si decidiste que GraphRAG te beneficia, acá hay un roadmap práctico:

**Empezá simple**: No necesitás Neo4j enterprise desde el día 1. Apache AGE sobre PostgreSQL es suficiente para empezar y validar el enfoque.

**Ontología iterativa**: Tu schema inicial va a estar mal. Diseñá para poder evolucionar. Usá propiedades flexibles en nodos.

**Extracción robusta**: La calidad del grafo depende de la extracción. Usá prompts con ejemplos (few-shot), schemas Zod para validación, y revisá muestras manualmente.

**Métricas desde el principio**: Medí precision/recall de retrieval antes de GraphRAG. Después compará. Sin números, no sabés si mejoró.`,
  },
  {
    id: 'decision',
    title: '¿GraphRAG es para vos?',
    icon: '🤔',
    diagram: <DecisionTreeDiagram />,
    content: `**Usá GraphRAG si:**
- Tus queries frecuentemente requieren conectar información de múltiples documentos
- Necesitás explicar el razonamiento (compliance, auditoría)
- Tu dominio tiene entidades y relaciones bien definidas
- La precisión en hechos específicos es crítica

**Quedate con Vector RAG si:**
- Tus queries son mayormente "encontrá el documento sobre X"
- El costo/complejidad de GraphRAG no se justifica
- No tenés recursos para diseñar y mantener una ontología
- La latencia ultra-baja es prioritaria

**Considerá híbrido si:**
- Tenés ambos tipos de queries
- Querés mejora incremental sin reescribir todo
- Tu dominio tiene estructura parcial`,
  },
];

// ==================== Components ====================

function SectionCard({ section }: { section: typeof sections[0] }) {
  return (
    <Card id={section.id} variant="bordered" className="scroll-mt-24">
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <span className="text-3xl">{section.icon}</span>
          <span>{section.title}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {section.diagram}
        <div className="prose prose-gray dark:prose-invert max-w-none mt-6">
          {section.content.split('\n\n').map((paragraph, i) => {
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

// ==================== Main Page ====================

export default function Demo2Page() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-black">
      {/* Header */}
      <div className="relative overflow-hidden border-b border-gray-200 dark:border-gray-800">
        <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 via-blue-500/10 to-purple-500/10" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <Badge variant="success" size="lg" className="mb-4">
                GraphRAG: Arquitectura Profunda
              </Badge>
              <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
                De Vector RAG a GraphRAG
              </h1>
              <p className="mt-4 max-w-2xl text-lg text-gray-600 dark:text-gray-300">
                Una guía técnica completa sobre arquitectura, trade-offs, ecosistema y mejores prácticas
                para implementar sistemas RAG basados en grafos de conocimiento.
              </p>
            </div>
            <div className="flex gap-3">
              <Link href="/demo">
                <Button variant="outline">Ver Demo Interactiva</Button>
              </Link>
              <Link href="/">
                <Button variant="ghost">Inicio</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-4">
          {/* Sidebar */}
          <div className="hidden lg:block">
            <TableOfContents />
          </div>

          {/* Content */}
          <div className="lg:col-span-3 space-y-8">
            {sections.map((section) => (
              <SectionCard key={section.id} section={section} />
            ))}

            {/* CTA */}
            <Card variant="bordered" className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20">
              <CardContent className="p-8 text-center">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                  ¿Listo para Experimentar?
                </h2>
                <p className="text-gray-600 dark:text-gray-300 mb-6 max-w-xl mx-auto">
                  Esta aplicación implementa GraphRAG con Apache AGE sobre PostgreSQL.
                  Probá el chat interactivo para ver la extracción de entidades y el grafo creciendo en tiempo real.
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <Link href="/chat">
                    <Button size="lg">Ir al Chat</Button>
                  </Link>
                  <Link href="/demo">
                    <Button variant="outline" size="lg">Demo Comparativa</Button>
                  </Link>
                  <Link href="/graph">
                    <Button variant="ghost" size="lg">Explorar Grafo</Button>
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
            <p className="mt-1">
              Contenido basado en investigación de Microsoft Research, papers académicos y experiencia práctica
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
