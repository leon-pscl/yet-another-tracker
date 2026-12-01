import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import { ApplicationsProvider } from "./lib/ApplicationContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Login } from "./pages/Login";
import { Applications } from "./pages/Applications";
import { Flow } from "./pages/Flow";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ApplicationsProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Applications />
                </ProtectedRoute>
              }
            />
            <Route
              path="/flow"
              element={
                <ProtectedRoute>
                  <Flow />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ApplicationsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
