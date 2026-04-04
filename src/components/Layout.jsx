import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const studentNav = [
  { path: '/', label: 'ホーム' },
  { path: '/trace', label: 'なぞり書き' },
  { path: '/write', label: '書き取り' },
  { path: '/gallery', label: 'みんなの作品' },
  { path: '/ranking', label: 'ランキング' },
  { path: '/profile', label: 'マイページ' },
];

const teacherNav = [
  { path: '/admin', label: '管理画面' },
  { path: '/admin/kanji', label: '漢字管理' },
  { path: '/admin/test', label: 'テスト配信' },
  { path: '/admin/students', label: '児童一覧' },
];

export default function Layout({ children }) {
  const { user, userDoc, logout, isTeacher } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-blue-600 text-white shadow-lg">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold no-underline text-white">
            漢字クエスト4
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm hidden sm:inline">{user?.displayName}</span>
            {isTeacher && (
              <span className="bg-yellow-400 text-black text-xs px-2 py-0.5 rounded-full font-bold">
                先生
              </span>
            )}
            <button
              onClick={logout}
              className="text-sm bg-blue-700 hover:bg-blue-800 px-3 py-1 rounded"
            >
              ログアウト
            </button>
          </div>
        </div>
      </header>

      <nav className="bg-white border-b shadow-sm overflow-x-auto">
        <div className="max-w-5xl mx-auto px-4 flex gap-1">
          {studentNav.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-3 py-2.5 text-sm font-medium no-underline whitespace-nowrap border-b-2 transition-colors ${
                location.pathname === item.path
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-blue-600'
              }`}
            >
              {item.label}
            </Link>
          ))}
          {isTeacher && (
            <>
              <div className="w-px bg-gray-200 mx-1" />
              {teacherNav.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-2.5 text-sm font-medium no-underline whitespace-nowrap border-b-2 transition-colors ${
                    location.pathname === item.path
                      ? 'border-yellow-500 text-yellow-600'
                      : 'border-transparent text-gray-600 hover:text-yellow-600'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </>
          )}
        </div>
      </nav>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">
        {children}
      </main>

      <footer className="bg-gray-100 border-t py-3 text-center text-xs text-gray-400">
        漢字クエスト4 - 小学4年生のための漢字練習アプリ
      </footer>
    </div>
  );
}
