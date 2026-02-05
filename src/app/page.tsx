'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Button } from '@/components/ui';
import type { HealthCheckResponse } from '@/lib/types';

// Feature card data
const features = [
  {
    title: 'Comparación Vista Dividida',
    description: 'Observa dos agentes IA respondiendo a los mismos mensajes lado a lado - uno sin memoria, otro con Knowledge Graph.',
    icon: '⚖️',
  },
  {
    title: 'Visualización del Grafo en Tiempo Real',
    description: 'Mira cómo el Knowledge Graph crece mientras el agente extrae entidades y relaciones de las conversaciones.',
    icon: '🕸️',
  },
  {
    title: 'Soporte Multi-Proveedor',
    description: 'Funciona con Ollama (local), OpenAI, Anthropic, Google, Groq y Fireworks. Probá con tu LLM preferido.',
    icon: '🔌',
  },
  {
    title: 'Evaluación Cuantitativa',
    description: 'Ejecutá evaluaciones automáticas con puntuación LLM-como-Juez para precisión, completitud y tasas de alucinación.',
    icon: '📊',
  },
];

// Navigation links
const navLinks = [
  {
    href: '/demo',
    title: 'Demo',
    description: 'Demo interactivo comparando ambos agentes lado a lado',
    icon: '🎮',
    primary: true,
  },
  {
    href: '/chat',
    title: 'Chat',
    description: 'Chateá con el agente con memoria de Knowledge Graph',
    icon: '💬',
    primary: false,
  },
  {
    href: '/evaluation',
    title: 'Evaluación',
    description: 'Ejecutá evaluaciones y mirá la comparación de métricas',
    icon: '📈',
    primary: false,
  },
  {
    href: '/graph',
    title: 'Grafo',
    description: 'Visualización del Knowledge Graph en pantalla completa',
    icon: '🌐',
    primary: false,
  },
  {
    href: '/datasets',
    title: 'Datasets',
    description: 'Gestioná datasets de conversaciones para las demos',
    icon: '📁',
    primary: false,
  },
  {
    href: '/demo2',
    title: 'GraphRAG Deep Dive',
    description: 'Guía técnica completa: arquitectura, trade-offs y mejores prácticas',
    icon: '🎓',
    primary: false,
  },
  {
    href: '/concepts',
    title: 'Conceptos',
    description: 'Aprendé sobre Knowledge Graphs, memoria LLM y evaluación',
    icon: '📚',
    primary: false,
  },
  {
    href: '/settings',
    title: 'Configuración',
    description: 'Configurá proveedores de IA y modelos',
    icon: '⚙️',
    primary: false,
  },
];

type HealthStatus = 'healthy' | 'degraded' | 'unhealthy' | 'loading' | 'error';

function StatusIndicator({ status }: { status: HealthStatus }) {
  const config: Record<HealthStatus, { color: string; label: string }> = {
    healthy: { color: 'bg-green-500', label: 'Todos los Sistemas Operativos' },
    degraded: { color: 'bg-yellow-500', label: 'Parcialmente Disponible' },
    unhealthy: { color: 'bg-red-500', label: 'Servicio No Disponible' },
    loading: { color: 'bg-gray-400 animate-pulse', label: 'Verificando...' },
    error: { color: 'bg-gray-400', label: 'No se Pudo Verificar' },
  };

  const { color, label } = config[status] || config.loading;

  return (
    <div className="flex items-center gap-2">
      <div className={`h-3 w-3 rounded-full ${color}`} />
      <span className="text-sm text-gray-600 dark:text-gray-400">{label}</span>
    </div>
  );
}

function SystemStatus() {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [status, setStatus] = useState<HealthStatus>('loading');

  useEffect(() => {
    async function checkHealth() {
      try {
        const response = await fetch('/api/health');
        if (response.ok) {
          const json = await response.json();
          if (json.success && json.data) {
            setHealth(json.data);
            setStatus(json.data.status as HealthStatus);
          } else {
            setStatus('error');
          }
        } else {
          setStatus('error');
        }
      } catch {
        setStatus('error');
      }
    }

    checkHealth();
    // Refresh every 30 seconds
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card variant="bordered" className="w-full">
      <CardHeader>
        <CardTitle className="text-lg">Estado del Sistema</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <StatusIndicator status={status} />

          {health && (
            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${health.database ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className="text-xs text-gray-600 dark:text-gray-400">Base de Datos</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${health.graphDatabase ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className="text-xs text-gray-600 dark:text-gray-400">Graph DB</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${health.ollama ? 'bg-green-500' : 'bg-yellow-500'}`} />
                <span className="text-xs text-gray-600 dark:text-gray-400">Ollama</span>
              </div>
            </div>
          )}

          {health?.ollamaModels && health.ollamaModels.length > 0 && (
            <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Modelos Disponibles:</p>
              <div className="flex flex-wrap gap-1">
                {health.ollamaModels.slice(0, 5).map((model) => (
                  <Badge key={model} variant="default" size="sm">
                    {model.split(':')[0]}
                  </Badge>
                ))}
                {health.ollamaModels.length > 5 && (
                  <Badge variant="default" size="sm">
                    +{health.ollamaModels.length - 5} more
                  </Badge>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-black">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <Badge variant="info" size="lg" className="mb-4">
              Sistema de Comparación de Agentes con Memoria
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl md:text-6xl">
              <span className="block">Hacé que tu Agente IA</span>
              <span className="block text-blue-600 dark:text-blue-400">Recuerde Todo</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600 dark:text-gray-300">
              Compará un agente IA sin memoria versus uno usando un Knowledge Graph para contexto persistente.
              Mirá la diferencia en tiempo real y medila con métricas cuantitativas.
            </p>

            {/* Primary CTA */}
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/demo">
                <Button size="lg" className="w-full sm:w-auto px-8">
                  Iniciar Demo
                </Button>
              </Link>
              <Link href="/evaluation">
                <Button variant="outline" size="lg" className="w-full sm:w-auto px-8">
                  Ejecutar Evaluación
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Features Grid */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-8 text-center">
            Características Principales
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <Card key={feature.title} variant="elevated" className="h-full">
                <CardContent className="p-6">
                  <div className="text-4xl mb-4">{feature.icon}</div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Navigation and Status */}
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Navigation Cards */}
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Empezar
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href} className="block">
                  <Card
                    variant={link.primary ? 'elevated' : 'bordered'}
                    className={`h-full transition-all hover:shadow-lg ${
                      link.primary
                        ? 'ring-2 ring-blue-500/50 hover:ring-blue-500'
                        : 'hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="text-3xl">{link.icon}</div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                            {link.title}
                            {link.primary && (
                              <Badge variant="success" size="sm">Empezá Acá</Badge>
                            )}
                          </h3>
                          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                            {link.description}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          {/* System Status */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Sistema
            </h2>
            <SystemStatus />
          </div>
        </div>

        {/* How It Works */}
        <section className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-8 text-center">
            Cómo Funciona
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            <Card variant="bordered">
              <CardContent className="p-6 text-center">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 text-xl font-bold mb-4">
                  1
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Cargar un Dataset
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Seleccioná un dataset pre-construido con conversaciones de múltiples días que incluyen info personal, proyectos y relaciones.
                </p>
              </CardContent>
            </Card>
            <Card variant="bordered">
              <CardContent className="p-6 text-center">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400 text-xl font-bold mb-4">
                  2
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Ejecutar la Simulación
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Mirá cómo ambos agentes reciben los mismos mensajes. El agente KG extrae entidades y construye un grafo de memoria en tiempo real.
                </p>
              </CardContent>
            </Card>
            <Card variant="bordered">
              <CardContent className="p-6 text-center">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 text-xl font-bold mb-4">
                  3
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Comparar Resultados
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Ejecutá preguntas de evaluación y mirá métricas cuantitativas mostrando el recall y precisión superior del agente con memoria.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Tech Stack */}
        <section className="mt-16 text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Construido Con
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'Apache AGE', 'Vercel AI SDK', 'react-force-graph'].map((tech) => (
              <Badge key={tech} variant="default" size="lg">
                {tech}
              </Badge>
            ))}
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="mt-16 border-t border-gray-200 dark:border-gray-800">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            <p>Sistema de Comparación de Agentes con Memoria</p>
            <p className="mt-1">
              Demostrando memoria con Knowledge Graph para agentes IA
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
