import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute({ children, requireTeacher = false }) {
  const { user, userDoc, loading, isTeacher, becomeTeacher } = useAuth();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-500">読み込み中...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requireTeacher && !isTeacher) {
    const handleSubmit = async (e) => {
      e.preventDefault();
      const result = await becomeTeacher(code);
      setMessage(result.message);
    };

    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-sm w-full mx-4 text-center">
          <div className="text-4xl mb-3">🔒</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">管理者エリア</h2>
          <p className="text-sm text-gray-500 mb-4">管理者パスコードを入力してください</p>
          <form onSubmit={handleSubmit}>
            <input
              type="password"
              inputMode="numeric"
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="パスコード"
              className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 text-center text-xl tracking-widest mb-3 focus:border-blue-400 focus:outline-none"
              autoFocus
            />
            {message && (
              <div className={`text-sm mb-3 ${message.includes('切り替え') ? 'text-green-600' : 'text-red-500'}`}>
                {message}
              </div>
            )}
            <button
              type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
            >
              確認
            </button>
          </form>
          <a href="/" className="text-sm text-gray-400 mt-4 inline-block hover:text-gray-600">
            ホームに戻る
          </a>
        </div>
      </div>
    );
  }

  return children;
}
