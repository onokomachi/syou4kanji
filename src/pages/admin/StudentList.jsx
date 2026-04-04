import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { useStudentList } from '../../hooks/useFirestore';
import { getBadgeLevel } from '../../components/ScoreDisplay';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';

export default function StudentList() {
  const { students, loading } = useStudentList();
  const [studentData, setStudentData] = useState({});
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoadingData(true);
      const data = {};
      for (const student of students) {
        try {
          const snap = await getDocs(collection(db, 'users', student.id, 'progress'));
          let totalCorrect = 0;
          let totalTests = 0;
          let bestAvg = 0;
          let kanjiCount = 0;

          for (const d of snap.docs) {
            const p = d.data();
            totalCorrect += p.correctCount || 0;
            totalTests += p.testCount || 0;
            bestAvg += p.bestScore || 0;
            kanjiCount += 1;
          }

          data[student.id] = {
            totalCorrect,
            totalTests,
            avgScore: kanjiCount > 0 ? Math.round(bestAvg / kanjiCount) : 0,
            kanjiCount,
          };
        } catch (e) {
          data[student.id] = { totalCorrect: 0, totalTests: 0, avgScore: 0, kanjiCount: 0 };
        }
      }
      setStudentData(data);
      setLoadingData(false);
    };

    if (students.length > 0) fetchData();
  }, [students]);

  const toggleRole = async (studentId, currentRole) => {
    const newRole = currentRole === 'teacher' ? 'student' : 'teacher';
    if (!confirm(`このユーザーのロールを「${newRole === 'teacher' ? '先生' : '児童'}」に変更しますか？`)) return;
    try {
      await updateDoc(doc(db, 'users', studentId), { role: newRole });
      alert('ロールを変更しました。ページを再読み込みしてください。');
    } catch (e) {
      alert('変更に失敗しました: ' + e.message);
    }
  };

  if (loading) {
    return <Layout><div className="text-center py-16 text-gray-400">読み込み中...</div></Layout>;
  }

  return (
    <Layout>
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-800">児童一覧（{students.length}人）</h2>

        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left px-4 py-2">名前</th>
                  <th className="text-center px-4 py-2">平均点</th>
                  <th className="text-center px-4 py-2">正解数</th>
                  <th className="text-center px-4 py-2">テスト回数</th>
                  <th className="text-center px-4 py-2">練習漢字数</th>
                  <th className="text-center px-4 py-2">バッジ</th>
                  <th className="text-center px-4 py-2">操作</th>
                </tr>
              </thead>
              <tbody>
                {students.map(s => {
                  const d = studentData[s.id] || {};
                  const badge = getBadgeLevel(d.totalCorrect || 0);
                  return (
                    <tr key={s.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 font-bold">{s.displayName}</td>
                      <td className="text-center px-4 py-2">{d.avgScore || 0}</td>
                      <td className="text-center px-4 py-2">{d.totalCorrect || 0}</td>
                      <td className="text-center px-4 py-2">{d.totalTests || 0}</td>
                      <td className="text-center px-4 py-2">{d.kanjiCount || 0}</td>
                      <td className="text-center px-4 py-2">
                        <span style={{ color: badge.color }} className="font-bold text-xs">
                          {badge.emoji} {badge.label}
                        </span>
                      </td>
                      <td className="text-center px-4 py-2">
                        <button
                          onClick={() => toggleRole(s.id, s.role)}
                          className="text-xs px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded"
                        >
                          先生にする
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
