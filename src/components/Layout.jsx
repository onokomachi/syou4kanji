import { useState } from 'react';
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

function AdminPasscodeModal({ onClose }) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const { becomeTeacher } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await becomeTeacher(code);
    setMessage(result.message);
    if (result.success) {
      setTimeout(() => onClose(), 1000);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl p-6 max-w-xs w-full mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-gray-800 mb-2">管理者モード</h3>
        <p className="text-sm text-gray-500 mb-4">パスコードを入力してください</p>
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            inputMode="numeric"
            value={code}
            onChange={e => setCode(e.target.value)}
            placeholder="パスコード"
            className="w-full border-2 border-gray-200 rounded-lg px-4 py-2 text-center text-xl tracking-widest mb-3 focus:border-blue-400 focus:outline-none"
            autoFocus
          />
          {message && (
            <div className={`text-sm mb-3 ${message.includes('切り替え') ? 'text-green-600' : 'text-red-500'}`}>
              {message}
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-bold"
            >
              閉じる
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold"
            >
              確認
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Layout({ children }) {
  const { user, userDoc, logout, isTeacher } = useAuth();
  const location = useLocation();
  const [showPasscode, setShowPasscode] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-blue-600 text-white shadow-lg">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold no-underline text-white">
            漢字クエスト4
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-sm hidden sm:inline">{user?.displayName}</span>
            {isTeacher && (
              <span className="bg-yellow-400 text-black text-xs px-2 py-0.5 rounded-full font-bold">
                先生
              </span>
            )}
            {!isTeacher && (
              <button
                onClick={() => setShowPasscode(true)}
                className="text-white/70 hover:text-white transition-colors p-1"
                title="管理者モード"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              </button>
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

      {showPasscode && <AdminPasscodeModal onClose={() => setShowPasscode(false)} />}
    </div>
  );
}
