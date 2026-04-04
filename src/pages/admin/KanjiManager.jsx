import { useState, useMemo } from 'react';
import Layout from '../../components/Layout';
import { GRADE4_KANJI } from '../../data/kanjiVG';
import { useConfig } from '../../hooks/useFirestore';

export default function KanjiManager() {
  const { config, updateConfig } = useConfig();
  const [selected, setSelected] = useState(new Set(config.activeKanji || []));
  const [saving, setSaving] = useState(false);
  const [tolerance, setTolerance] = useState(config.tolerance || 15);

  const toggleKanji = (char) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(char)) {
        next.delete(char);
      } else {
        next.add(char);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelected(new Set(GRADE4_KANJI.map(k => k.character)));
  };

  const clearAll = () => {
    setSelected(new Set());
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateConfig({
        activeKanji: Array.from(selected),
        tolerance: Number(tolerance),
      });
      alert('保存しました！');
    } catch (e) {
      alert('保存に失敗しました: ' + e.message);
    }
    setSaving(false);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-gray-800">漢字管理</h2>

        <div className="bg-white rounded-xl shadow-sm border p-4 space-y-4">
          <h3 className="font-bold">判定の閾値（しきいち）設定</h3>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="5"
              max="30"
              value={tolerance}
              onChange={(e) => setTolerance(e.target.value)}
              className="flex-1"
            />
            <span className="text-lg font-bold w-12 text-center">{tolerance}</span>
          </div>
          <p className="text-xs text-gray-400">
            小さい値=厳しい判定、大きい値=やさしい判定（推奨: 15）
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">練習する漢字を選択（{selected.size}字選択中）</h3>
            <div className="flex gap-2">
              <button onClick={selectAll} className="text-xs px-3 py-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200">
                全選択
              </button>
              <button onClick={clearAll} className="text-xs px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200">
                全解除
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {GRADE4_KANJI.map(k => (
              <button
                key={k.character}
                onClick={() => toggleKanji(k.character)}
                className={`w-11 h-11 flex items-center justify-center rounded border text-lg font-bold transition-all ${
                  selected.has(k.character)
                    ? 'bg-blue-500 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300'
                }`}
              >
                {k.character}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg disabled:opacity-50"
        >
          {saving ? '保存中...' : '設定を保存する'}
        </button>
      </div>
    </Layout>
  );
}
