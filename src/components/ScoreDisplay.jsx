import { getGrade } from '../utils/strokeValidator';

export default function ScoreDisplay({ result, onRetry, onNext }) {
  if (!result) return null;

  const { grade, label, emoji } = getGrade(result.score);

  const bgColor = {
    hanamaru: 'bg-pink-50 border-pink-300',
    maru: 'bg-green-50 border-green-300',
    sankaku: 'bg-yellow-50 border-yellow-300',
    batsu: 'bg-red-50 border-red-300',
  }[grade];

  return (
    <div className={`p-6 rounded-xl border-2 ${bgColor} text-center`}>
      <div className="text-6xl mb-2">{emoji}</div>
      <div className="text-2xl font-bold mb-2">{label}</div>
      <div className="text-4xl font-bold text-gray-800 mb-4">{result.score}点</div>

      <div className="grid grid-cols-3 gap-2 mb-4 text-sm">
        <div className="bg-white/70 rounded p-2">
          <div className="text-gray-500">筆順</div>
          <div className="font-bold text-lg">{result.strokeOrder}%</div>
        </div>
        <div className="bg-white/70 rounded p-2">
          <div className="text-gray-500">形</div>
          <div className="font-bold text-lg">{result.shape}%</div>
        </div>
        <div className="bg-white/70 rounded p-2">
          <div className="text-gray-500">はみ出し</div>
          <div className="font-bold text-lg">{result.overflow}%</div>
        </div>
      </div>

      {result.details.length > 0 && (
        <div className="text-left mb-4">
          <div className="text-sm font-bold text-gray-600 mb-1">アドバイス:</div>
          {result.details.map((d, i) => (
            <div key={i} className="text-sm text-gray-600">- {d.message}</div>
          ))}
        </div>
      )}

      <div className="flex gap-2 justify-center">
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded font-bold"
          >
            もう一度
          </button>
        )}
        {onNext && (
          <button
            onClick={onNext}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold"
          >
            次の漢字へ
          </button>
        )}
      </div>
    </div>
  );
}
