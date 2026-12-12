import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { AboutPage, PrivacyPage, TermsPage } from './pages/AboutPrivacyTermsPages';
import { AdminPage } from './pages/AdminPage';
import { CommunityPage } from './pages/CommunityPage';
import { CropsPage } from './pages/CropsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiagnosePage } from './pages/DiagnosePage';
import { DiagnosisDetailPage } from './pages/DiagnosisDetailPage';
import { GuidesPage } from './pages/GuidesPage';
import { HistoryPage } from './pages/HistoryPage';
import { LandingPage } from './pages/LandingPage';
import { MarketPricesPage } from './pages/MarketPricesPage';
import { OfficerPage } from './pages/OfficerPage';
import { OutbreaksPage } from './pages/OutbreaksPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportsPage } from './pages/ReportsPage';
import { WeatherPage } from './pages/WeatherPage';

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/diagnose" element={<DiagnosePage />} />
              <Route path="/diagnosis/:id" element={<DiagnosisDetailPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/weather" element={<WeatherPage />} />
              <Route path="/crops" element={<CropsPage />} />
              <Route path="/guides" element={<GuidesPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/market-prices" element={<MarketPricesPage />} />
              <Route path="/outbreaks" element={<OutbreaksPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/officer" element={<OfficerPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
