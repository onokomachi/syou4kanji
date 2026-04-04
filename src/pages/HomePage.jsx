import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCurrentTest } from '../hooks/useFirestore';
import Layout from '../components/Layout';

const modes = [
  {
    path: '/trace',
    title: 'なぞり書き',
    desc: '手本をなぞって練習しよう',
    icon: '✏️',
    color: 'from-green-400 to-emerald-500',
  },
  {
    path: '/write',
    title: '書き取りテスト',
    desc: '漢字を正しく書けるかチャレンジ！',
    icon: '📝',
    color: 'from-blue-400 to-indigo-500',
  },
  {
    path: '/gallery',
    title: 'みんなの作品',
    desc: 'きれいに書けた字を見てみよう',
    icon: '🖼️',
    color: 'from-purple-400 to-pink-500',
  },
  {
    path: '/ranking',
    title: 'ランキング',
    desc: 'みんなのがんばりを見よう',
    icon: '🏆',
    color: 'from-yellow-400 to-orange-500',
  },
  {
    path: '/profile',
    title: 'マイページ',
    desc: '自分の記録を確認しよう',
    icon: '👤',
    color: 'from-cyan-400 to-blue-500',
  },
];

export default function HomePage() {
  const { userDoc } = useAuth();
  const currentTest = useCurrentTest();

  return (
    <Layout>
      <div className="space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800">
            ようこそ、{userDoc?.displayName || 'ゲスト'}さん！
          </h1>
          <p className="text-gray-500 mt-1">今日も漢字の練習をがんばろう！</p>
        </div>

        {currentTest?.isActive && (
          <Link to="/minitest" className="block no-underline">
            <div className="bg-red-50 border-2 border-red-400 rounded-xl p-4 text-center animate-pulse">
              <div className="text-2xl mb-1">🔔</div>
              <div className="text-red-600 font-bold text-lg">豆テストが配信されました！</div>
              <div className="text-red-500 text-sm">タップして受けよう</div>
            </div>
          </Link>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {modes.map(mode => (
            <Link
              key={mode.path}
              to={mode.path}
              className="no-underline"
            >
              <div className={`bg-gradient-to-br ${mode.color} rounded-xl p-4 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105`}>
                <div className="text-3xl mb-2">{mode.icon}</div>
                <div className="font-bold">{mode.title}</div>
                <div className="text-xs opacity-80 mt-1">{mode.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
