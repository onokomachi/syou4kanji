import { useCallback } from 'react';
import Layout from '../components/Layout';
import { useGallery } from '../hooks/useFirestore';
import { useAuth } from '../hooks/useAuth';
import { doc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase';

function GalleryItem({ item }) {
  const { user } = useAuth();

  const handleLike = useCallback(async () => {
    try {
      await updateDoc(doc(db, 'gallery', item.id), {
        likes: increment(1),
      });
    } catch (e) {
      console.error('Like failed:', e);
    }
  }, [item.id]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">
          {(item.userName || '?')[0]}
        </div>
        <div>
          <div className="text-sm font-bold">{item.userName}</div>
          <div className="text-xs text-gray-400">{item.score}点</div>
        </div>
        <div className="ml-auto text-3xl font-bold text-gray-300">{item.kanji}</div>
      </div>

      <StrokeReplay strokeData={item.strokeData} kanji={item.kanji} />

      <div className="flex items-center justify-between mt-2">
        <button
          onClick={handleLike}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-pink-500 transition-colors"
        >
          ♥ {item.likes || 0}
        </button>
        <div className="text-xs text-gray-400">
          {item.createdAt?.toDate?.()?.toLocaleDateString?.('ja-JP') || ''}
        </div>
      </div>
    </div>
  );
}

function StrokeReplay({ strokeData }) {
  if (!strokeData || strokeData.length === 0) return null;

  const size = 150;
  const scale = size / 100;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="bg-gray-50 rounded-lg mx-auto">
      <rect x="1" y="1" width={size - 2} height={size - 2} fill="none" stroke="#e5e7eb" strokeWidth="1" />
      <line x1={size / 2} y1="0" x2={size / 2} y2={size} stroke="#e5e7eb" strokeWidth="0.5" strokeDasharray="3,3" />
      <line x1="0" y1={size / 2} x2={size} y2={size / 2} stroke="#e5e7eb" strokeWidth="0.5" strokeDasharray="3,3" />
      {strokeData.map((stroke, idx) => {
        if (!stroke.points || stroke.points.length < 2) return null;
        const d = stroke.points.map((p, i) =>
          `${i === 0 ? 'M' : 'L'}${p.x * scale} ${p.y * scale}`
        ).join(' ');
        return (
          <path
            key={idx}
            d={d}
            stroke="#1f2937"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );
      })}
    </svg>
  );
}

export default function GalleryPage() {
  const items = useGallery();

  return (
    <Layout>
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-800">みんなの作品</h2>
        <p className="text-sm text-gray-500">
          書き取りテストで90点以上をとると、ここにのるよ！
        </p>

        {items.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <div className="text-5xl mb-3">🖼️</div>
            <div>まだ作品がありません</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {items.map(item => (
              <GalleryItem key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
