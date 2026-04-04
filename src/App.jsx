import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import TracePage from './pages/TracePage';
import WritePage from './pages/WritePage';
import MiniTestPage from './pages/MiniTestPage';
import GalleryPage from './pages/GalleryPage';
import RankingPage from './pages/RankingPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/admin/AdminDashboard';
import KanjiManager from './pages/admin/KanjiManager';
import TestDeployer from './pages/admin/TestDeployer';
import StudentList from './pages/admin/StudentList';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
          <Route path="/trace" element={<ProtectedRoute><TracePage /></ProtectedRoute>} />
          <Route path="/write" element={<ProtectedRoute><WritePage /></ProtectedRoute>} />
          <Route path="/minitest" element={<ProtectedRoute><MiniTestPage /></ProtectedRoute>} />
          <Route path="/gallery" element={<ProtectedRoute><GalleryPage /></ProtectedRoute>} />
          <Route path="/ranking" element={<ProtectedRoute><RankingPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute requireTeacher><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/kanji" element={<ProtectedRoute requireTeacher><KanjiManager /></ProtectedRoute>} />
          <Route path="/admin/test" element={<ProtectedRoute requireTeacher><TestDeployer /></ProtectedRoute>} />
          <Route path="/admin/students" element={<ProtectedRoute requireTeacher><StudentList /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
