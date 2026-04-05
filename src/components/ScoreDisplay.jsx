// Gemini API判定結果の表示コンポーネント
// results: [{isCorrect: bool|null, advice: string}]
// questions: [{q, a, text}]
// images: [base64|null] - 自分が書いた字の画像
// generalAdvice: string
export default function ScoreDisplay({ results, questions, images, generalAdvice, onRetry }) {
  if (!results || results.length === 0) return null;

  const correctCount = results.filter(r => r.isCorrect === true).length;
  const total = results.length;

  return (
    <div className="space-y-4">
      {/* スコアサマリー */}
      <div className="bg-white rounded-xl shadow-sm border p-4 text-center">
        <div className="text-5xl font-bold mb-1">
          {correctCount === total ? '💯' : correctCount >= total * 0.8 ? '🎉' : correctCount >= total * 0.5 ? '💪' : '📝'}
        </div>
        <div className="text-3xl font-bold text-gray-800">
          {correctCount} / {total} 問正解
        </div>
        {correctCount === total && (
          <div className="text-green-600 font-bold mt-1">全問正解！すばらしい！</div>
        )}
      </div>

      {/* 各問題の結果 */}
      <div className="space-y-3">
        {results.map((r, i) => {
          const q = questions[i];
          if (!q) return null;
          const isCorrect = r.isCorrect === true;
          const isUnanswered = r.isCorrect === null;
          const myImage = images?.[i] || null;

          return (
            <div
              key={i}
              className={`rounded-xl border-2 p-4 ${
                isCorrect
                  ? 'bg-green-50 border-green-300'
                  : isUnanswered
                  ? 'bg-gray-50 border-gray-300'
                  : 'bg-red-50 border-red-300'
              }`}
            >
              {/* ○/× マーク + 例文 */}
              <div className="flex items-start gap-3 mb-3">
                <div className={`text-3xl font-bold flex-shrink-0 ${
                  isCorrect ? 'text-green-500' : isUnanswered ? 'text-gray-400' : 'text-red-500'
                }`}>
                  {isCorrect ? '○' : isUnanswered ? '—' : '×'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-gray-600">
                    {q.text.replace(`【${q.q}】`, `（${q.q}）`)}
                  </div>
                </div>
              </div>

              {/* 自分の字 と 正解の字 を並べて表示 */}
              <div className="flex items-center justify-center gap-4 mb-3">
                {/* 自分が書いた字 */}
                <div className="text-center">
                  <div className="text-xs text-gray-500 mb-1">あなたの字</div>
                  {myImage ? (
                    <img
                      src={`data:image/png;base64,${myImage}`}
                      alt="自分の字"
                      className="w-20 h-20 rounded-lg border-2 border-gray-200 bg-white object-contain"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-lg border-2 border-gray-200 bg-white flex items-center justify-center text-gray-300 text-xs">
                      未回答
                    </div>
                  )}
                </div>

                {/* 矢印 */}
                <div className="text-gray-300 text-xl">→</div>

                {/* 正解の字 */}
                <div className="text-center">
                  <div className="text-xs text-gray-500 mb-1">正解</div>
                  <div className="w-20 h-20 rounded-lg border-2 border-gray-200 bg-white flex items-center justify-center text-5xl font-bold text-gray-700">
                    {q.a}
                  </div>
                </div>
              </div>

              {/* アドバイス */}
              {r.advice && (
                <div className={`text-sm ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                  {r.advice}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 総合アドバイス */}
      {generalAdvice && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="text-sm font-bold text-blue-700 mb-1">先生からのアドバイス</div>
          <div className="text-sm text-blue-800">{generalAdvice}</div>
        </div>
      )}

      {/* もう一度ボタン */}
      {onRetry && (
        <button
          onClick={onRetry}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg"
        >
          もう一度チャレンジ
        </button>
      )}
    </div>
  );
}

// バッジレベル（ProfilePage等で使う）
export function getBadgeLevel(totalCorrect) {
  if (totalCorrect >= 300) return { label: '金バッジ', color: '#f59e0b', emoji: '🥇' };
  if (totalCorrect >= 150) return { label: '銀バッジ', color: '#9ca3af', emoji: '🥈' };
  if (totalCorrect >= 50) return { label: '銅バッジ', color: '#b45309', emoji: '🥉' };
  return { label: 'ビギナー', color: '#60a5fa', emoji: '🔰' };
}
