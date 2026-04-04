import { useState, useMemo } from 'react';
import Layout from '../components/Layout';
import KanjiCanvas from '../components/KanjiCanvas';
import KanjiCard from '../components/KanjiCard';
import ScoreDisplay from '../components/ScoreDisplay';
import { GRADE4_KANJI, getKanjiData } from '../data/kanjiVG';
import { normalizeStrokes } from '../utils/normalizer';
import { validateKanji } from '../utils/strokeValidator';
import { useConfig, useProgress } from '../hooks/useFirestore';
import { useAuth } from '../hooks/useAuth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

export default function WritePage() {
  const [selectedKanji, setSelectedKanji] = useState(null);
  const [result, setResult] = useState(null);
  const [lastStrokes, setLastStrokes] = useState(null);
  const { config } = useConfig();
  const { updateProgress } = useProgress();
  const { user } = useAuth();

  const activeKanjiList = useMemo(() => {
    if (config.activeKanji && config.activeKanji.length > 0) {
      return GRADE4_KANJI.filter(k => config.activeKanji.includes(k.character));
    }
    return GRADE4_KANJI;
  }, [config.activeKanji]);

  const kanjiData = useMemo(() => {
    return selectedKanji ? getKanjiData(selectedKanji) : null;
  }, [selectedKanji]);

  const handleStrokesComplete = async (strokes) => {
    if (!kanjiData) return;
    const normalized = normalizeStrokes(strokes, 300, 300);
    const validationResult = validateKanji(normalized, kanjiData, config.tolerance || 15);
    setResult(validationResult);
    setLastStrokes(normalized);
    await updateProgress(selectedKanji, validationResult.score, 'write');

    // 高得点ならギャラリーに自動投稿
    if (validationResult.score >= 90 && user) {
      try {
        await setDoc(doc(db, 'gallery', `${user.uid}_${selectedKanji}_${Date.now()}`), {
          kanji: selectedKanji,
          userId: user.uid,
          userName: user.displayName || '',
          strokeData: normalized,
          score: validationResult.score,
          likes: 0,
          createdAt: serverTimestamp(),
        });
      } catch (e) {
        console.error('Gallery save failed:', e);
      }
    }
  };

  const handleRetry = () => {
    setResult(null);
    setLastStrokes(null);
  };

  const handleNext = () => {
    const currentIdx = activeKanjiList.findIndex(k => k.character === selectedKanji);
    const nextIdx = (currentIdx + 1) % activeKanjiList.length;
    setSelectedKanji(activeKanjiList[nextIdx].character);
    setResult(null);
    setLastStrokes(null);
  };

  return (
    <Layout>
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-800">書き取りテスト</h2>
        <p className="text-sm text-gray-500">手本なしで漢字を書いてみよう！90点以上ならみんなの作品に自動で投稿されるよ。</p>

        <div className="flex flex-wrap gap-1">
          {activeKanjiList.map(k => (
            <KanjiCard
              key={k.character}
              kanji={k.character}
              selected={selectedKanji === k.character}
              onClick={setSelectedKanji}
            />
          ))}
        </div>

        {selectedKanji && kanjiData && (
          <div className="flex flex-col items-center gap-4">
            <div className="text-4xl font-bold text-gray-800">
              「{selectedKanji}」を書こう
            </div>

            {!result ? (
              <KanjiCanvas
                width={300}
                height={300}
                showGuide={false}
                onStrokesComplete={handleStrokesComplete}
              />
            ) : (
              <ScoreDisplay
                result={result}
                onRetry={handleRetry}
                onNext={handleNext}
              />
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
