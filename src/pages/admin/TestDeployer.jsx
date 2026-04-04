import { useState } from 'react';
import Layout from '../../components/Layout';
import { GRADE4_KANJI } from '../../data/kanjiVG';
import { useAuth } from '../../hooks/useAuth';
import { useCurrentTest } from '../../hooks/useFirestore';
import { doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';

export default function TestDeployer() {
  const [selected, setSelected] = useState(new Set());
  const [deploying, setDeploying] = useState(false);
  const { user } = useAuth();
  const currentTest = useCurrentTest();

  const toggleKanji = (char) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(char)) next.delete(char);
      else next.add(char);
      return next;
    });
  };

  const deployTest = async () => {
    if (selected.size === 0) {
      alert('テストする漢字を1つ以上選んでください');
      return;
    }
    setDeploying(true);
    try {
      const testId = `test_${Date.now()}`;
      await setDoc(doc(db, 'admin', 'currentTest'), {
        isActive: true,
        kanji: Array.from(selected),
        startedAt: serverTimestamp(),
        createdBy: user.uid,
      });
      await setDoc(doc(db, 'testResults', testId), {
        kanjiList: Array.from(selected),
        createdAt: serverTimestamp(),
        createdBy: user.uid,
      });
      alert(`${selected.size}問の豆テストを配信しました！`);
    } catch (e) {
      alert('配信に失敗しました: ' + e.message);
    }
    setDeploying(false);
  };

  const stopTest = async () => {
    try {
      await setDoc(doc(db, 'admin', 'currentTest'), {
        isActive: false,
        kanji: [],
        startedAt: null,
        createdBy: null,
      });
      alert('テストを終了しました');
    } catch (e) {
      alert('終了に失敗しました: ' + e.message);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-gray-800">豆テスト配信</h2>

        {currentTest?.isActive && (
          <div className="bg-red-50 border-2 border-red-300 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-red-700">テスト配信中！</div>
                <div className="text-sm text-red-500">
                  対象漢字: {currentTest.kanji?.join('、')}
                </div>
              </div>
              <button
                onClick={stopTest}
                className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700"
              >
                テスト終了
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border p-4 space-y-4">
          <h3 className="font-bold">テストする漢字を選択（{selected.size}字）</h3>

          <div className="flex flex-wrap gap-1">
            {GRADE4_KANJI.map(k => (
              <button
                key={k.character}
                onClick={() => toggleKanji(k.character)}
                className={`w-11 h-11 flex items-center justify-center rounded border text-lg font-bold transition-all ${
                  selected.has(k.character)
                    ? 'bg-red-500 text-white border-red-600'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-red-300'
                }`}
              >
                {k.character}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={deployTest}
          disabled={deploying || selected.size === 0}
          className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-lg disabled:opacity-50"
        >
          {deploying ? '配信中...' : `${selected.size}問の豆テストを配信する`}
        </button>
      </div>
    </Layout>
  );
}
