import { Navigate, Route, Routes } from 'react-router';
import { AppFrame } from './components/app-frame';
import { PayBandsPage } from './pages/pay-bands-page';
import { PeoplePage } from './pages/people-page';
import { StatusPage } from './pages/status-page';

export function App() {
  return (
    <AppFrame>
      <Routes>
        <Route path="/people" element={<PeoplePage />} />
        <Route path="/pay-bands" element={<PayBandsPage />} />
        <Route path="/status" element={<StatusPage />} />
        {/* Covers "/" too. */}
        <Route path="*" element={<Navigate to="/people" replace />} />
      </Routes>
    </AppFrame>
  );
}
