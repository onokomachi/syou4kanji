import { useState, useRef, createRef } from 'react';
import Layout from '../components/Layout';
import KanjiCanvas from '../components/KanjiCanvas';
import ScoreDisplay from '../components/ScoreDisplay';
import { getKanjiByChar } from '../data/kanjiData';
import { getStrokeCount } from '../data/strokeCounts';
import { useCurrentTest, useProgress } from '../hooks/useFirestore';
import { useAuth } from '../hooks/useAuth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

const API_URL = '/api/judge';

export default function MiniTestPage() {
  const currentTest = useCurrentTest();
  const { user } = useAuth();
  const { updateProgress } = useProgress();

  const [started, setStarted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(null);
  const [hasDrawn, setHasDrawn] = useState({});
  const [judging, setJudging] = useState(false);
  const [results, setResults] = useState(null);
  const [generalAdvice, setGeneralAdvice] = useState('');
  const [savedImages, setSavedImages] = useState([]);
  const canvasRefs = useRef([]);

  const kanjiList = currentTest?.kanji || [];
  const questions = kanjiList.map(k => {
    const data = getKanjiByChar(k);
    return data || { q: k, a: k, text: `【${k}】を書きましょう。` };
  });

  const startTest = () => {
    setStarted(true);
    setActiveIndex(0);
    setHasDrawn({});
    setResults(null);
    setGeneralAdvice('');
    setSavedImages([]);
    canvasRefs.current = questions.map(() => createRef());
  };

  const handleJudge = async () => {
    if (questions.length === 0) return;
    setJudging(true);

    const questionTexts = questions.map(q => q.a);
    const images = canvasRefs.current.map(ref => ref.current?.getImageBase64() || null);

    setSavedImages([...images]);
    try {
      localStorage.setItem('lastTestImages', JSON.stringify(images));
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

      // 進捗を保存
      let correctCount = 0;
      for (let i = 0; i < questions.length; i++) {
        const r = data.results?.[i];
        if (r && r.isCorrect !== null) {
          await updateProgress(questions[i].a, r.isCorrect ? 100 : 0, 'test');
          if (r.isCorrect) correctCount++;
        }
      }

      // テスト結果をFirestoreに送信
      if (user && currentTest) {
        try {
          const testId = `test_${currentTest.startedAt?.seconds || Date.now()}`;
          const scores = {};
          for (let i = 0; i < questions.length; i++) {
            scores[questions[i].a] = data.results?.[i]?.isCorrect ? 100 : 0;
          }
          await setDoc(doc(db, 'testResults', testId, 'submissions', user.uid), {
            scores,
            totalScore: questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0,
            submittedAt: serverTimestamp(),
          });
        } catch (e) {
          console.error('Test submission failed:', e);
        }
      }
    } catch (e) {
      console.error('Judge error:', e);
      alert('判定に失敗しました。もう一度ためしてください。');
    }

    setJudging(false);
  };

  // テストが配信されていない場合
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

  // まだ開始していない場合
  if (!started) {
    return (
      <Layout>
        <div className="space-y-6 text-center py-8">
          <div className="text-6xl">📝</div>
          <h2 className="text-2xl font-bold text-gray-800">豆テスト</h2>
          <p className="text-gray-600">{kanjiList.length}問のテストです。がんばろう！</p>
          <button
            onClick={startTest}
            className="px-8 py-4 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold text-lg shadow-lg"
          >
            テスト開始！
          </button>
        </div>
      </Layout>
    );
  }

  // 結果表示
  if (results) {
    return (
      <Layout>
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-800">豆テスト - 結果</h2>
          <ScoreDisplay
            results={results}
            questions={questions}
            images={savedImages}
            generalAdvice={generalAdvice}
          />
        </div>
      </Layout>
    );
  }

  const answeredCount = Object.keys(hasDrawn).filter(k => hasDrawn[k]).length;

  // 問題UI（WritePage と同じパターン）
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

  return (
    <Layout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">豆テスト</h2>
          <span className="text-sm text-gray-500">{answeredCount} / {kanjiList.length} 問回答</span>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-red-500 h-2 rounded-full transition-all"
            style={{ width: `${kanjiList.length > 0 ? (answeredCount / kanjiList.length) * 100 : 0}%` }}
          />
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
                  <div className="flex-1 text-sm text-gray-700">
                    {renderSentence(q)}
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
                        「<span className="font-bold text-gray-800 text-base">{q.q}</span>」を漢字で書こう
                      </span>
                    </div>
                    <div className="flex justify-center">
                      <KanjiCanvas
                        ref={canvasRefs.current[i]}
                        size={280}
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
          className="w-full py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold text-lg disabled:opacity-40 transition-colors"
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
