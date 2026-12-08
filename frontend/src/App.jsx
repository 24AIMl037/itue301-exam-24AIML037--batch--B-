import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import BookParcelPage from './pages/BookParcelPage';
import LoginPage from './pages/LoginPage';
import MyParcelsPage from './pages/MyParcelsPage';

const AgentPanel = lazy(() => import('./pages/AgentPanel'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <NavBar />
          <main className="main-content">
            <Suspense
              fallback={
                <div className="state-box">
                  <div className="spinner" />
                  <p>Loading page...</p>
                </div>
              }
            >
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/book"
                  element={
                    <ProtectedRoute>
                      <BookParcelPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-parcels"
                  element={
                    <ProtectedRoute>
                      <MyParcelsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/agent"
                  element={
                    <ProtectedRoute allowedRoles={['agent']}>
                      <AgentPanel />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
