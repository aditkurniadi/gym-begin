import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/shared/ProtectedRoute';
import Layout from './components/shared/Layout';
import Login from './features/auth/Login';
import Register from './features/auth/Register';
import Dashboard from './features/dashboard/Dashboard';
import Exercises from './features/exercises/Exercises';
import Routines from './features/routines/Routines';
import RoutineDetail from './features/routines/RoutineDetail';
import Schedule from './features/schedule/Schedule';
import Nutrition from './features/nutrition/Nutrition';
import { ProfileSettings } from './features/profile/ProfileSettings';
import History from './features/schedule/History';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Application Layout */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="routines" element={<Routines />} />
            <Route path="routines/:id" element={<RoutineDetail />} />
            <Route path="exercises" element={<Exercises />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="history" element={<History />} />
            <Route path="nutrition" element={<Nutrition />} />
            <Route path="profile" element={<ProfileSettings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
