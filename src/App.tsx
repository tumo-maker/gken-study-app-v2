import { HashRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { StartScreen } from './pages/StartScreen/StartScreen';
import { StudySetup, type StudySettings } from './pages/StudySetup/StudySetup';
import { StudySession } from './pages/StudySession/StudySession';
import { Dashboard } from './pages/Dashboard/Dashboard';
import './styles/global.css';

function StartScreenWrapper() {
  const navigate = useNavigate();
  const { state } = useApp();
  const hasHistory = state.storage.answers.length > 0;
  if (hasHistory) {
    return <Navigate to="/dashboard" replace />;
  }
  return (
    <StartScreen
      onStart={() => navigate('/setup')}
      hasHistory={false}
      onDashboard={() => navigate('/dashboard')}
    />
  );
}

function StudySetupWrapper() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialSettings = (location.state as StudySettings | null) ?? undefined;
  return (
    <StudySetup
      onStart={(settings) => navigate('/study', { state: settings })}
      onBack={() => navigate('/')}
      initialSettings={initialSettings}
    />
  );
}

export function App() {
  return (
    <AppProvider>
      <a href="#main-content" className="skip-link">
        コンテンツにスキップ
      </a>
      <HashRouter>
        <div id="main-content">
          <Routes>
            <Route path="/" element={<StartScreenWrapper />} />
            <Route path="/setup" element={<StudySetupWrapper />} />
            <Route path="/study" element={<StudySession />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </div>
      </HashRouter>
    </AppProvider>
  );
}
