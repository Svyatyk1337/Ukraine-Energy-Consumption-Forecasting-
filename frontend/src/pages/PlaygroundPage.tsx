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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="bg-white/5 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">🧪 Model Playground</h1>
            <p className="text-gray-400 text-sm mt-1">👤 {user?.username} • 🏷️ {user?.role}</p>
          </div>
          <button
            onClick={logout}
            className="px-6 py-2 bg-gradient-to-r from-red-500 to-pink-500 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-red-500/50 transition transform hover:scale-105 duration-200"
          >
            🚪 Вихід
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls Card */}
          <div className="lg:col-span-2">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl p-8 hover:border-white/20 transition">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <span>⚙️</span> Параметри прогнозу
              </h2>

              <div className="space-y-6">
                {/* Model Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    🤖 Модель
                  </label>
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none transition"
                  >
                    {models.map((model) => (
                      <option key={model} value={model} className="bg-slate-900">
                        {model}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Instance Count Slider */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-semibold text-gray-300">
                      📊 Кількість прикладів: <span className="text-blue-400">{instanceCount}</span>
                    </label>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={instanceCount}
                    onChange={(e) => setInstanceCount(parseInt(e.target.value))}
                    className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                {/* Features Info */}
                <div className="p-4 bg-blue-500/10 border border-blue-400/30 rounded-lg">
                  <p className="text-sm text-gray-300">
                    💡 Генеруються <span className="font-semibold text-blue-300">{instanceCount}</span> випадкових прикладів з <span className="font-semibold text-blue-300">{selectedModel === 'daily_mapie_model' ? '19' : '47'}</span> ознаками
                  </p>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-400/30 rounded-lg text-sm text-red-300">
                    ⚠️ {error}
                  </div>
                )}

                {/* Predict Button */}
                <button
                  onClick={handlePredict}
                  disabled={loading || !selectedModel}
                  className="w-full py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold rounded-lg hover:shadow-lg hover:shadow-purple-500/50 transition disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 duration-200 flex items-center justify-center gap-2"
                >
                  {loading ? '⏳ Обробка...' : '🚀 Запустити прогноз'}
                </button>
              </div>
            </div>
          </div>

          {/* Stats Sidebar */}
          <div className="space-y-6">
            {/* Models Card */}
            <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border border-blue-400/30 rounded-2xl p-6">
              <p className="text-gray-400 text-sm mb-2">📦 Активних моделей</p>
              <p className="text-3xl font-bold text-blue-300">{models.length}</p>
            </div>

            {/* Predictions Card */}
            <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 border border-purple-400/30 rounded-2xl p-6">
              <p className="text-gray-400 text-sm mb-2">📈 Прогнозів</p>
              <p className="text-3xl font-bold text-purple-300">{predictions?.length || 0}</p>
            </div>

            {/* Role Card */}
            <div className="bg-gradient-to-br from-pink-500/10 to-pink-600/10 border border-pink-400/30 rounded-2xl p-6">
              <p className="text-gray-400 text-sm mb-2">👥 Ваша роль</p>
              <p className="text-lg font-semibold text-pink-300 capitalize">{user?.role}</p>
            </div>
          </div>
        </div>

        {/* Results */}
        {predictions && (
          <div className="mt-8">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl p-8">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <span>📊</span> Результати прогнозу
              </h2>

              <div className="space-y-4">
                <p className="text-gray-300">
                  ✅ Отримано <span className="font-semibold text-green-300">{predictions.length}</span> успішних прогнозів
                </p>
                <div className="max-h-96 overflow-y-auto rounded-lg border border-white/10">
                  <table className="w-full text-sm">
                    <thead className="bg-white/5 sticky top-0 border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3 text-left text-gray-300 font-semibold">№</th>
                        <th className="px-4 py-3 text-right text-gray-300 font-semibold">Прогноз</th>
                        <th className="px-4 py-3 text-right text-gray-300 font-semibold">Округлено</th>
                      </tr>
                    </thead>
                    <tbody>
                      {predictions.map((pred, idx) => (
                        <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition">
                          <td className="px-4 py-3 text-gray-300">{idx + 1}</td>
                          <td className="px-4 py-3 text-right text-blue-300 font-mono">{pred.toFixed(6)}</td>
                          <td className="px-4 py-3 text-right text-purple-300 font-semibold">{pred.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
