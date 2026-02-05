'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button, Card, CardHeader, CardTitle, CardContent, Badge } from '@/components/ui';
import type { Dataset } from '@/lib/types';

interface DatasetSummary {
  id: string;
  name: string;
  description: string;
  totalDays: number;
  totalMessages: number;
  persona: { name: string; occupation: string };
  isCustom?: boolean;
}

interface NewDatasetForm {
  id: string;
  name: string;
  description: string;
  personaName: string;
  personaOccupation: string;
  personaContext: string;
  daysJson: string;
}

const initialFormState: NewDatasetForm = {
  id: '',
  name: '',
  description: '',
  personaName: '',
  personaOccupation: '',
  personaContext: '',
  daysJson: `[
  {
    "dayNumber": 1,
    "dayLabel": "Día 1",
    "messages": [
      { "role": "user", "content": "Hola, soy [nombre]" }
    ]
  }
]`,
};

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<NewDatasetForm>(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);

  const fetchDatasets = useCallback(async () => {
    try {
      const response = await fetch('/api/dataset');
      const data = await response.json();
      if (data.success) {
        setDatasets(data.data.datasets);
      }
    } catch (err) {
      console.error('Failed to fetch datasets:', err);
      setError('Error cargando datasets');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDatasets();
  }, [fetchDatasets]);

  const handleViewDataset = async (id: string) => {
    try {
      const response = await fetch(`/api/dataset/${id}`);
      const data = await response.json();
      if (data.success) {
        setSelectedDataset(data.data.dataset);
      }
    } catch (err) {
      console.error('Failed to fetch dataset:', err);
    }
  };

  const handleCreateDataset = async () => {
    if (!form.id || !form.name || !form.personaName) {
      setError('Por favor completa los campos requeridos');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let days;
      try {
        days = JSON.parse(form.daysJson);
      } catch {
        setError('JSON de días inválido');
        setIsSubmitting(false);
        return;
      }

      const totalMessages = days.reduce((sum: number, day: { messages: unknown[] }) => sum + day.messages.length, 0);

      const newDataset: Dataset = {
        id: form.id,
        name: form.name,
        description: form.description,
        persona: {
          name: form.personaName,
          occupation: form.personaOccupation,
          context: form.personaContext,
        },
        days,
        totalMessages,
      };

      const response = await fetch('/api/dataset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDataset),
      });

      const data = await response.json();
      if (data.success) {
        setShowForm(false);
        setForm(initialFormState);
        fetchDatasets();
      } else {
        setError(data.error || 'Error creando dataset');
      }
    } catch (err) {
      console.error('Failed to create dataset:', err);
      setError('Error creando dataset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteDataset = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este dataset?')) return;

    try {
      const response = await fetch(`/api/dataset/${id}`, {
        method: 'DELETE',
      });

      const data = await response.json();
      if (data.success) {
        fetchDatasets();
        if (selectedDataset?.id === id) {
          setSelectedDataset(null);
        }
      } else {
        setError(data.error || 'Error eliminando dataset');
      }
    } catch (err) {
      console.error('Failed to delete dataset:', err);
      setError('Error eliminando dataset');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Gestión de Datasets</h1>
          </div>
          <Button onClick={() => setShowForm(true)} disabled={showForm}>
            + Nuevo Dataset
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            <button onClick={() => setError(null)} className="text-xs text-red-500 underline mt-1">
              Cerrar
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Dataset List */}
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Datasets Disponibles</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-4">
                    <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  </div>
                ) : datasets.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                    No hay datasets disponibles
                  </p>
                ) : (
                  <div className="space-y-2">
                    {datasets.map((dataset) => (
                      <div
                        key={dataset.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedDataset?.id === dataset.id
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                            : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                        }`}
                        onClick={() => handleViewDataset(dataset.id)}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-900 dark:text-white text-sm truncate">
                            {dataset.name}
                          </span>
                          <div className="flex items-center gap-2">
                            {dataset.isCustom && (
                              <Badge variant="info" size="sm">Custom</Badge>
                            )}
                            {dataset.isCustom && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteDataset(dataset.id);
                                }}
                                className="text-red-500 hover:text-red-700 p-1"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {dataset.persona.name} • {dataset.totalDays} días • {dataset.totalMessages} mensajes
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Dataset Details / Create Form */}
          <div className="lg:col-span-2">
            {showForm ? (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Crear Nuevo Dataset</CardTitle>
                    <button
                      onClick={() => {
                        setShowForm(false);
                        setForm(initialFormState);
                      }}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        ID *
                      </label>
                      <input
                        type="text"
                        value={form.id}
                        onChange={(e) => setForm((f) => ({ ...f, id: e.target.value.toLowerCase().replace(/\s/g, '-') }))}
                        placeholder="mi-dataset"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Nombre *
                      </label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Mi Dataset"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Descripción
                    </label>
                    <textarea
                      value={form.description}
                      onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                      placeholder="Descripción del dataset..."
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Nombre Persona *
                      </label>
                      <input
                        type="text"
                        value={form.personaName}
                        onChange={(e) => setForm((f) => ({ ...f, personaName: e.target.value }))}
                        placeholder="Juan"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Ocupación
                      </label>
                      <input
                        type="text"
                        value={form.personaOccupation}
                        onChange={(e) => setForm((f) => ({ ...f, personaOccupation: e.target.value }))}
                        placeholder="Developer"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Contexto
                      </label>
                      <input
                        type="text"
                        value={form.personaContext}
                        onChange={(e) => setForm((f) => ({ ...f, personaContext: e.target.value }))}
                        placeholder="Tech"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Días y Mensajes (JSON)
                    </label>
                    <textarea
                      value={form.daysJson}
                      onChange={(e) => setForm((f) => ({ ...f, daysJson: e.target.value }))}
                      rows={10}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-mono bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        setForm(initialFormState);
                      }}
                    >
                      Cancelar
                    </Button>
                    <Button onClick={handleCreateDataset} isLoading={isSubmitting}>
                      Crear Dataset
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : selectedDataset ? (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{selectedDataset.name}</CardTitle>
                    <button
                      onClick={() => setSelectedDataset(null)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">{selectedDataset.description}</p>

                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">{selectedDataset.days.length}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Días</div>
                      </div>
                      <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">{selectedDataset.totalMessages}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Mensajes</div>
                      </div>
                      <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="text-lg font-bold text-purple-600">{selectedDataset.persona.name}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{selectedDataset.persona.occupation}</div>
                      </div>
                    </div>

                    <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                      <h4 className="font-medium text-gray-900 dark:text-white mb-3">Mensajes por Día</h4>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {selectedDataset.days.map((day) => (
                          <div key={day.dayNumber} className="border border-gray-200 dark:border-gray-700 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium text-sm text-gray-900 dark:text-white">{day.dayLabel}</span>
                              <Badge variant="default" size="sm">{day.messages.length} msgs</Badge>
                            </div>
                            <div className="space-y-1">
                              {day.messages.slice(0, 3).map((msg, idx) => (
                                <p key={idx} className="text-xs text-gray-600 dark:text-gray-400 truncate">
                                  {msg.content}
                                </p>
                              ))}
                              {day.messages.length > 3 && (
                                <p className="text-xs text-gray-400 dark:text-gray-500">
                                  +{day.messages.length - 3} más...
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="h-full min-h-[400px] flex items-center justify-center">
                <div className="text-center">
                  <svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Selecciona un Dataset
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Elige un dataset de la lista para ver sus detalles o crea uno nuevo.
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
