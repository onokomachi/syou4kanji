import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { useStudentList } from '../../hooks/useFirestore';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';

export default function AdminDashboard() {
  const { students, loading } = useStudentList();
  const [stats, setStats] = useState({ totalStudents: 0, avgScore: 0, weakKanji: [] });

  useEffect(() => {
    const fetchStats = async () => {
      const kanjiScores = {};
      let totalScore = 0;
      let scoreCount = 0;

      for (const student of students) {
        try {
          const progressSnap = await getDocs(collection(db, 'users', student.id, 'progress'));
          for (const doc of progressSnap.docs) {
            const data = doc.data();
            const kanji = doc.id;
            if (!kanjiScores[kanji]) {
              kanjiScores[kanji] = { total: 0, count: 0 };
            }
            kanjiScores[kanji].total += data.bestScore || 0;
            kanjiScores[kanji].count += 1;
            totalScore += data.bestScore || 0;
            scoreCount += 1;
          }
        } catch (e) {
          // skip if no progress
        }
      }

      const weakKanji = Object.entries(kanjiScores)
        .map(([kanji, s]) => ({ kanji, avg: Math.round(s.total / s.count) }))
        .filter(k => k.avg < 70)
        .sort((a, b) => a.avg - b.avg)
        .slice(0, 10);

      setStats({
        totalStudents: students.length,
        avgScore: scoreCount > 0 ? Math.round(totalScore / scoreCount) : 0,
        weakKanji,
      });
    };

    if (students.length > 0) {
      fetchStats();
    }
  }, [students]);

  if (loading) {
    return <Layout><div className="text-center py-16 text-gray-400">読み込み中...</div></Layout>;
  }

  return (
    <Layout>
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-gray-800">管理者ダッシュボード</h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl shadow-sm border p-4 text-center">
            <div className="text-3xl font-bold text-blue-600">{stats.totalStudents}</div>
            <div className="text-sm text-gray-500">登録児童数</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-4 text-center">
            <div className="text-3xl font-bold text-green-600">{stats.avgScore}</div>
            <div className="text-sm text-gray-500">平均スコア</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-4 text-center">
            <div className="text-3xl font-bold text-purple-600">{stats.weakKanji.length}</div>
            <div className="text-sm text-gray-500">苦手な漢字</div>
          </div>
        </div>

        {stats.weakKanji.length > 0 && (
          <div className="bg-red-50 rounded-xl p-4">
            <h3 className="font-bold text-red-700 mb-2">クラスで苦手な漢字</h3>
            <div className="grid grid-cols-5 gap-2">
              {stats.weakKanji.map(k => (
                <div key={k.kanji} className="bg-white rounded-lg p-2 text-center">
                  <div className="text-2xl font-bold">{k.kanji}</div>
                  <div className="text-xs text-red-500">平均{k.avg}点</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
