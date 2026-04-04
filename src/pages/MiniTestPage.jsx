import { useState, useMemo } from 'react';
import Layout from '../components/Layout';
import KanjiCanvas from '../components/KanjiCanvas';
import ScoreDisplay from '../components/ScoreDisplay';
import { getKanjiData } from '../data/kanjiVG';
import { normalizeStrokes } from '../utils/normalizer';
import { validateKanji } from '../utils/strokeValidator';
import { useCurrentTest, useConfig, useProgress } from '../hooks/useFirestore';
import { useAuth } from '../hooks/useAuth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

export default function MiniTestPage() {
  const currentTest = useCurrentTest();
  const { config } = useConfig();
  const { user } = useAuth();
  const { updateProgress } = useProgress();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState({});
  const [finished, setFinished] = useState(false);

  const kanjiList = currentTest?.kanji || [];
  const currentKanji = kanjiList[currentIndex];
  const kanjiData = useMemo(() => currentKanji ? getKanjiData(currentKanji) : null, [currentKanji]);

  if (!currentTest?.isActive) {
    return (
      <Layout>
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🔕</div>
          <h2 className="text-xl font-bold text-gray-800">現在配信中のテストはありません</h2>
          <p className="text-gray-500 mt-2">先生がテストを配信するとここに表示されます</p>
        </div>
      </Layout>
    );
  }

  if (finished) {
    const totalScore = Object.values(results).reduce((sum, r) => sum + r.score, 0);
    const avgScore = Math.round(totalScore / kanjiList.length);

    return (
      <Layout>
        <div className="text-center space-y-4">
          <div className="text-6xl mb-2">🎉</div>
          <h2 className="text-2xl font-bold text-gray-800">テスト完了！</h2>
          <div className="text-5xl font-bold text-blue-600">{avgScore}点</div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-w-md mx-auto">
            {kanjiList.map(k => {
              const r = results[k];
              return (
                <div key={k} className={`p-2 rounded-lg text-center ${
                  r?.score >= 70 ? 'bg-green-50' : 'bg-red-50'
                }`}>
                  <div className="text-2xl font-bold">{k}</div>
                  <div className="text-sm font-bold">{r?.score || 0}点</div>
                </div>
              );
            })}
          </div>
        </div>
      </Layout>
    );
  }

  const handleStrokesComplete = async (strokes) => {
    if (!kanjiData) return;
    const normalized = normalizeStrokes(strokes, 300, 300);
    const validationResult = validateKanji(normalized, kanjiData, config.tolerance || 15);

    const newResults = { ...results, [currentKanji]: validationResult };
    setResults(newResults);
    await updateProgress(currentKanji, validationResult.score, 'test');

    // 最後の問題なら結果を送信
    if (currentIndex >= kanjiList.length - 1) {
      const scores = {};
      let total = 0;
      for (const k of kanjiList) {
        const s = newResults[k]?.score || 0;
        scores[k] = s;
        total += s;
      }

      if (user && currentTest) {
        try {
          const testId = `test_${currentTest.startedAt?.seconds || Date.now()}`;
          await setDoc(doc(db, 'testResults', testId, 'submissions', user.uid), {
            scores,
            totalScore: Math.round(total / kanjiList.length),
            submittedAt: serverTimestamp(),
          });
        } catch (e) {
          console.error('Test submission failed:', e);
        }
      }
      setFinished(true);
    }
  };

  const handleNext = () => {
    if (currentIndex < kanjiList.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setFinished(true);
    }
  };

  const currentResult = results[currentKanji];

  return (
    <Layout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">豆テスト</h2>
          <div className="text-sm text-gray-500">
            {currentIndex + 1} / {kanjiList.length}
          </div>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all"
            style={{ width: `${((currentIndex + 1) / kanjiList.length) * 100}%` }}
          />
        </div>

        <div className="flex flex-col items-center gap-4">
          <div className="text-4xl font-bold text-gray-800">
            「{currentKanji}」を書こう
          </div>

          {!currentResult ? (
            <KanjiCanvas
              width={300}
              height={300}
              showGuide={false}
              onStrokesComplete={handleStrokesComplete}
            />
          ) : (
            <ScoreDisplay
              result={currentResult}
              onRetry={null}
              onNext={handleNext}
            />
          )}
        </div>
      </div>
    </Layout>
  );
}
