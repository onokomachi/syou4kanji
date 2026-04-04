import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { getBadgeLevel } from '../utils/strokeValidator';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

export default function ProfilePage() {
  const { user, userDoc } = useAuth();
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchProgress = async () => {
      const snap = await getDocs(collection(db, 'users', user.uid, 'progress'));
      const data = snap.docs.map(d => ({ kanji: d.id, ...d.data() }));
      setProgress(data);
      setLoading(false);
    };
    fetchProgress();
  }, [user]);

  const totalCorrect = progress.reduce((sum, p) => sum + (p.correctCount || 0), 0);
  const totalTests = progress.reduce((sum, p) => sum + (p.testCount || 0), 0);
  const totalTrace = progress.reduce((sum, p) => sum + (p.traceCount || 0), 0);
  const maxStreak = Math.max(0, ...progress.map(p => p.streakDays || 0));
  const badge = getBadgeLevel(totalCorrect);

  const masteredKanji = progress.filter(p => p.bestScore >= 90);
  const learningKanji = progress.filter(p => p.bestScore >= 50 && p.bestScore < 90);
  const needsPractice = progress.filter(p => p.bestScore < 50);

  if (loading) {
    return (
      <Layout>
        <div className="text-center py-16 text-gray-400">読み込み中...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="bg-white rounded-xl shadow-sm border p-6 text-center">
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-3xl mx-auto mb-2">
            {(user?.displayName || '?')[0]}
          </div>
          <h2 className="text-xl font-bold">{user?.displayName}</h2>
          <div className="mt-2">
            <span
              className="inline-block px-3 py-1 rounded-full text-sm font-bold text-white"
              style={{ backgroundColor: badge.color }}
            >
              {badge.label}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="正解数" value={totalCorrect} unit="問" />
          <StatCard label="テスト回数" value={totalTests} unit="回" />
          <StatCard label="なぞり回数" value={totalTrace} unit="回" />
          <StatCard label="最長連続" value={maxStreak} unit="日" />
        </div>

        <div className="space-y-3">
          <KanjiSection
            title="マスターした漢字"
            emoji="💮"
            kanji={masteredKanji}
            color="bg-pink-50"
          />
          <KanjiSection
            title="もう少しの漢字"
            emoji="🔺"
            kanji={learningKanji}
            color="bg-yellow-50"
          />
          <KanjiSection
            title="練習が必要な漢字"
            emoji="❌"
            kanji={needsPractice}
            color="bg-red-50"
          />
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ label, value, unit }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border p-3 text-center">
      <div className="text-2xl font-bold text-gray-800">{value}</div>
      <div className="text-xs text-gray-500">{label}（{unit}）</div>
    </div>
  );
}

function KanjiSection({ title, emoji, kanji, color }) {
  if (kanji.length === 0) return null;
  return (
    <div className={`${color} rounded-xl p-4`}>
      <div className="font-bold text-sm mb-2">
        {emoji} {title}（{kanji.length}字）
      </div>
      <div className="flex flex-wrap gap-1">
        {kanji.map(k => (
          <span key={k.kanji} className="bg-white/70 px-2 py-1 rounded text-sm font-bold">
            {k.kanji}
            <span className="text-xs text-gray-400 ml-1">{k.bestScore}点</span>
          </span>
        ))}
      </div>
    </div>
  );
}
