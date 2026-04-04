import { getBadgeLevel } from '../utils/strokeValidator';

export default function RankingList({ rankings, currentUserId }) {
  if (!rankings || rankings.length === 0) {
    return (
      <div className="text-center text-gray-400 py-8">
        まだランキングデータがありません
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {rankings.map((entry, idx) => {
        const badge = getBadgeLevel(entry.correctCount || 0);
        const isMe = entry.userId === currentUserId;

        return (
          <div
            key={entry.userId}
            className={`flex items-center gap-3 p-3 rounded-lg ${
              isMe ? 'bg-blue-50 border-2 border-blue-300' : 'bg-white border border-gray-100'
            }`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
              idx === 0 ? 'bg-yellow-400 text-white' :
              idx === 1 ? 'bg-gray-300 text-white' :
              idx === 2 ? 'bg-amber-600 text-white' :
              'bg-gray-100 text-gray-500'
            }`}>
              {idx + 1}
            </div>
            <div className="flex-1">
              <div className="font-bold text-sm">
                {entry.userName}
                {isMe && <span className="text-blue-500 text-xs ml-1">(自分)</span>}
              </div>
              <div className="text-xs text-gray-400">
                <span style={{ color: badge.color }}>{badge.label}</span>
                {entry.streakDays > 0 && ` | ${entry.streakDays}日連続`}
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold text-lg">{entry.score || 0}</div>
              <div className="text-xs text-gray-400">pt</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
