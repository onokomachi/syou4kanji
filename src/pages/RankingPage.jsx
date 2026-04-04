import Layout from '../components/Layout';
import RankingList from '../components/RankingList';
import { useRankings } from '../hooks/useFirestore';
import { useAuth } from '../hooks/useAuth';

export default function RankingPage() {
  const rankings = useRankings();
  const { user } = useAuth();

  return (
    <Layout>
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-800">ランキング</h2>
        <p className="text-sm text-gray-500">
          みんなのがんばりが見えるよ！毎日練習してランクアップしよう。
        </p>
        <RankingList rankings={rankings} currentUserId={user?.uid} />
      </div>
    </Layout>
  );
}
