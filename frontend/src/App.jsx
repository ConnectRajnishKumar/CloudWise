import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CloudWiseProvider } from './hooks/useCloudWise';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardPage from './pages/DashboardPage';
import WorkloadInputPage from './pages/WorkloadInputPage';
import RecommendationsPage from './pages/RecommendationsPage';
import CostComparisonPage from './pages/CostComparisonPage';
import SimulatorPage from './pages/SimulatorPage';
import SavedScenariosPage from './pages/SavedScenariosPage';
import ScenarioDetailPage from './pages/ScenarioDetailPage';
import CompareScenariosPage from './pages/CompareScenariosPage';
import HowWeDecidePage from './pages/HowWeDecidePage';
import SettingsPage from './pages/SettingsPage';

function App() {
  return (
    <CloudWiseProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/workload" element={<WorkloadInputPage />} />
            <Route path="/recommendations" element={<RecommendationsPage />} />
            <Route path="/costs" element={<CostComparisonPage />} />
            <Route path="/simulator" element={<SimulatorPage />} />
            <Route path="/scenarios" element={<SavedScenariosPage />} />
            <Route path="/scenario/:id" element={<ScenarioDetailPage />} />
            <Route path="/compare" element={<CompareScenariosPage />} />
            <Route path="/how-we-decide" element={<HowWeDecidePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CloudWiseProvider>
  );
}

export default App;
