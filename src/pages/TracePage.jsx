import { useState, useMemo } from 'react';
import Layout from '../components/Layout';
import KanjiCanvas from '../components/KanjiCanvas';
import KanjiCard from '../components/KanjiCard';
import ScoreDisplay from '../components/ScoreDisplay';
import { GRADE4_KANJI, getKanjiData } from '../data/kanjiVG';
import { normalizeStrokes } from '../utils/normalizer';
import { validateKanji } from '../utils/strokeValidator';
import { useConfig, useProgress } from '../hooks/useFirestore';

export default function TracePage() {
  const [selectedKanji, setSelectedKanji] = useState(null);
  const [result, setResult] = useState(null);
  const { config } = useConfig();
  const { updateProgress } = useProgress();

  const activeKanjiList = useMemo(() => {
    if (config.activeKanji && config.activeKanji.length > 0) {
      return GRADE4_KANJI.filter(k => config.activeKanji.includes(k.character));
    }
    return GRADE4_KANJI;
  }, [config.activeKanji]);

  const kanjiData = useMemo(() => {
    return selectedKanji ? getKanjiData(selectedKanji) : null;
  }, [selectedKanji]);

  const handleStrokesComplete = (strokes) => {
    if (!kanjiData) return;
    const normalized = normalizeStrokes(strokes, 300, 300);
    const validationResult = validateKanji(normalized, kanjiData, config.tolerance || 15);
    setResult(validationResult);
    updateProgress(selectedKanji, validationResult.score, 'trace');
  };

  const handleRetry = () => {
    setResult(null);
  };

  const handleNext = () => {
    const currentIdx = activeKanjiList.findIndex(k => k.character === selectedKanji);
    const nextIdx = (currentIdx + 1) % activeKanjiList.length;
    setSelectedKanji(activeKanjiList[nextIdx].character);
    setResult(null);
  };

  return (
    <Layout>
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-800">なぞり書き練習</h2>
        <p className="text-sm text-gray-500">手本をなぞって漢字を練習しよう。うすい線の上をていねいになぞってね。</p>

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
              「{selectedKanji}」をなぞろう
            </div>

            {!result ? (
              <KanjiCanvas
                width={300}
                height={300}
                guideStrokes={kanjiData.strokes}
                showGuide={true}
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
