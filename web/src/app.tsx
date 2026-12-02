import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { fetchHealth } from './api/health';
import { AppFrame } from './components/app-frame';
import { Toaster } from './components/toast';
import { PayBandsPage } from './pages/pay-bands-page';
import { PeoplePage } from './pages/people-page';
import { StatusPage } from './pages/status-page';

export function App() {
  // Wakes the API and the database while the first screen loads. The answer is not needed.
  // The status page asks for itself and shows the answer.
  const openedOn = useRef(useLocation().pathname);
  useEffect(() => {
    if (openedOn.current !== '/status') {
      fetchHealth().catch(() => {});
    }
  }, []);

  return (
    <AppFrame>
      <Toaster />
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
