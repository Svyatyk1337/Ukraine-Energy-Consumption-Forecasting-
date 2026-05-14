import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiClient } from '../lib/api/client';
import type { PredictResponse } from '../types/index';

export const PlaygroundPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [instanceCount, setInstanceCount] = useState(1);
  const [predictions, setPredictions] = useState<number[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        const modelList = await apiClient.listModels();
        setModels(modelList);
        if (modelList.length > 0) {
          setSelectedModel(modelList[0]);
        }
      } catch (err) {
        setError('Failed to load models');
      }
    };
    loadModels();
  }, []);

  const generateRandomData = () => {
    // Determine feature count based on selected model
    const featureCount = selectedModel === 'daily_mapie_model' ? 19 : 47;
    const instances: number[][] = [];
    for (let i = 0; i < instanceCount; i++) {
      const row: number[] = [];
      for (let j = 0; j < featureCount; j++) {
        row.push(Math.random() * 1000);
      }
      instances.push(row);
    }
    return instances;
  };

  const handlePredict = async () => {
    try {
      setLoading(true);
      setError(null);
      const instances = generateRandomData();
      const response: PredictResponse = await apiClient.predict(selectedModel, instances);
      setPredictions(response.predictions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Model Playground</h1>
            <p className="text-gray-600 text-sm">Welcome, {user?.username} ({user?.role})</p>
          </div>
          <button
            onClick={logout}
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
          >
            Вихід
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Controls */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Параметри прогнозу</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Модель
                </label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {models.map((model) => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Кількість прикладів: {instanceCount}
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={instanceCount}
                  onChange={(e) => setInstanceCount(parseInt(e.target.value))}
                  className="w-full"
                />
              </div>

              <p className="text-sm text-gray-600 p-3 bg-blue-50 rounded">
                💡 Генеруються {instanceCount} випадкових прикладів з {selectedModel === 'daily_mapie_model' ? '19' : '47'} ознаками
              </p>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <button
                onClick={handlePredict}
                disabled={loading || !selectedModel}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold py-3 rounded-lg hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Обробка...' : 'Запустити прогноз'}
              </button>
            </div>
          </div>

          {/* Results */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Результати</h2>

            {predictions ? (
              <div className="space-y-3">
                <p className="text-sm text-gray-600">
                  Отримано {predictions.length} прогнозів
                </p>
                <div className="max-h-96 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-3 py-2 text-left">Index</th>
                        <th className="px-3 py-2 text-right">Прогноз</th>
                      </tr>
                    </thead>
                    <tbody>
                      {predictions.map((pred, idx) => (
                        <tr key={idx} className="border-b hover:bg-gray-50">
                          <td className="px-3 py-2">{idx}</td>
                          <td className="px-3 py-2 text-right font-semibold">
                            {pred.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">
                Запустіть прогноз, щоб побачити результати
              </p>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="mt-8 grid grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Активних моделей</p>
            <p className="text-2xl font-bold text-blue-600">{models.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Прогнозів</p>
            <p className="text-2xl font-bold text-purple-600">
              {predictions?.length || 0}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Ваша роль</p>
            <p className="text-2xl font-bold text-green-600 capitalize">
              {user?.role}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
