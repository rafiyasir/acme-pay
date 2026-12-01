import { Navigate, Route, Routes } from 'react-router';
import { AppFrame } from './components/app-frame';
import { PayBandsPage } from './pages/pay-bands-page';
import { PeoplePage } from './pages/people-page';

export function App() {
  return (
    <AppFrame>
      <Routes>
        <Route path="/people" element={<PeoplePage />} />
        <Route path="/pay-bands" element={<PayBandsPage />} />
        {/* Covers "/" too. */}
        <Route path="*" element={<Navigate to="/people" replace />} />
      </Routes>
    </AppFrame>
  );
}
