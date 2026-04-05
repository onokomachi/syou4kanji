import { useState, useRef, createRef } from 'react';
import Layout from '../components/Layout';
import KanjiCanvas from '../components/KanjiCanvas';
import ScoreDisplay from '../components/ScoreDisplay';
import { GRADE4_KANJI, getRandomQuestions } from '../data/kanjiData';
import { getStrokeCount } from '../data/strokeCounts';
import { useConfig, useProgress } from '../hooks/useFirestore';

const API_URL = '/api/judge';
const QUESTION_COUNT = 5;

export default function TracePage() {
  const { config } = useConfig();
  const { updateProgress } = useProgress();

  const [questions, setQuestions] = useState(null);
  const [activeIndex, setActiveIndex] = useState(null);
  const [hasDrawn, setHasDrawn] = useState({});
  const [judging, setJudging] = useState(false);
  const [results, setResults] = useState(null);
  const [generalAdvice, setGeneralAdvice] = useState('');
  const [savedImages, setSavedImages] = useState([]);
  const canvasRefs = useRef([]);

  const startQuiz = () => {
    const qs = getRandomQuestions(QUESTION_COUNT, config.activeKanji);
    setQuestions(qs);
    setActiveIndex(0);
    setHasDrawn({});
    setResults(null);
    setGeneralAdvice('');
    setSavedImages([]);
    canvasRefs.current = qs.map(() => createRef());
  };

  const handleJudge = async () => {
    if (!questions) return;
    setJudging(true);

    const questionTexts = questions.map(q => q.a);
    const images = canvasRefs.current.map(ref => ref.current?.getImageBase64() || null);

    setSavedImages([...images]);
    try {
      localStorage.setItem('lastTraceImages', JSON.stringify(images));
    } catch (e) { /* ignore */ }

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questions: questionTexts,
          images,
          strokeCounts: questionTexts.map(q => getStrokeCount(q)),
        }),
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);

      const data = await res.json();
      setResults(data.results || []);
      setGeneralAdvice(data.generalAdvice || '');
      setActiveIndex(null);

      for (let i = 0; i < questions.length; i++) {
        const r = data.results?.[i];
        if (r && r.isCorrect !== null) {
          await updateProgress(questions[i].a, r.isCorrect ? 100 : 0, 'trace');
        }
      }
    } catch (e) {
      console.error('Judge error:', e);
      alert('判定に失敗しました。もう一度ためしてください。');
    }

    setJudging(false);
  };

  const answeredCount = Object.keys(hasDrawn).filter(k => hasDrawn[k]).length;

  const renderSentence = (q) => {
    const parts = q.text.split(/【|】/);
    if (parts.length === 3) {
      return (
        <span>
          {parts[0]}
          <span className="bg-yellow-200 text-yellow-900 px-1 rounded font-bold">{parts[1]}</span>
          {parts[2]}
        </span>
      );
    }
    return <span>{q.text}</span>;
  };

  if (!questions) {
    return (
      <Layout>
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-gray-800">なぞり書き練習</h2>
          <p className="text-sm text-gray-500">
            お手本を見ながら漢字を書こう！ {QUESTION_COUNT}問ずつ練習できるよ。
          </p>
          <div className="text-center py-8">
            <button
              onClick={startQuiz}
              className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all"
            >
              練習スタート！
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  if (results) {
    return (
      <Layout>
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-800">なぞり書き - 結果</h2>
          <ScoreDisplay
            results={results}
            questions={questions}
            images={savedImages}
            generalAdvice={generalAdvice}
            onRetry={startQuiz}
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">なぞり書き練習</h2>
          <span className="text-sm text-gray-500">{answeredCount} / {QUESTION_COUNT} 問回答</span>
        </div>

        <div className="space-y-3">
          {questions.map((q, i) => {
            const isActive = activeIndex === i;
            const drawn = hasDrawn[i];

            return (
              <div key={i} className="bg-white rounded-xl shadow-sm border overflow-hidden">
                <button
                  onClick={() => setActiveIndex(isActive ? null : i)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                    drawn ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {drawn ? '✓' : i + 1}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-gray-700">{renderSentence(q)}</div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      「<span className="font-bold text-gray-600">{q.a}</span>」をなぞろう
                    </div>
                  </div>
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform ${isActive ? 'rotate-180' : ''}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                <div className={isActive ? 'px-4 pb-4 border-t bg-gray-50' : 'hidden'}>
                    <div className="text-center py-2">
                      <span className="text-xs text-gray-500">
                        うすい字の上をていねいになぞろう
                      </span>
                    </div>
                    <div className="flex justify-center">
                      <KanjiCanvas
                        ref={canvasRefs.current[i]}
                        size={280}
                        guideKanji={q.a}
                        onDrawChange={(has) => setHasDrawn(prev => ({ ...prev, [i]: has }))}
                      />
                    </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={handleJudge}
          disabled={judging || answeredCount === 0}
          className="w-full py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold text-lg disabled:opacity-40 transition-colors"
        >
          {judging ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              判定中...
            </span>
          ) : (
            `${answeredCount}問を判定する`
          )}
        </button>
      </div>
    </Layout>
  );
}
