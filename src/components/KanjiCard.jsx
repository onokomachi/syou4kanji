export default function KanjiCard({ kanji, selected, onClick, score }) {
  return (
    <button
      onClick={() => onClick?.(kanji)}
      className={`w-14 h-14 flex flex-col items-center justify-center rounded-lg border-2 text-xl font-bold transition-all relative ${
        selected
          ? 'border-blue-500 bg-blue-50 text-blue-700'
          : 'border-gray-200 bg-white text-gray-800 hover:border-blue-300 hover:bg-blue-50'
      }`}
    >
      {kanji}
      {score !== undefined && score > 0 && (
        <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full text-[8px] flex items-center justify-center text-white font-bold ${
          score >= 90 ? 'bg-pink-400' : score >= 70 ? 'bg-green-400' : score >= 50 ? 'bg-yellow-400' : 'bg-red-400'
        }`}>
          {score >= 90 ? '◎' : score >= 70 ? '○' : score >= 50 ? '△' : '×'}
        </div>
      )}
    </button>
  );
}
