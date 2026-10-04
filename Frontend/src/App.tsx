import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";
import { LandingPage } from "./pages/landing/LandingPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { SignupPage } from "./pages/auth/SignupPage";
import { MePage } from "./pages/auth/MePage";
import { ChatPage } from "./pages/ChatPage";
import { SkillsPage } from "./pages/SkillsPage";
import { ToolRegistryPage } from "./pages/ToolRegistryPage";
import { AgentsPage } from "./pages/AgentsPage";
import { useAuthStore } from "./store/authStore";

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/auth/signup" element={<SignupPage />} />

      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ChatPage />} />
        <Route path="skills" element={<SkillsPage />} />
        <Route path="tools" element={<ToolRegistryPage />} />
        <Route path="agents" element={<AgentsPage />} />
        <Route path="account" element={<MePage />} />
      </Route>

      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="chat" replace />} />
        <Route path="chat/:conversationId?" element={<ChatPage />} />
        <Route path="skills" element={<SkillsPage />} />
        <Route path="tools" element={<ToolRegistryPage />} />
        <Route path="agents" element={<AgentsPage />} />
        <Route path="account" element={<MePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
