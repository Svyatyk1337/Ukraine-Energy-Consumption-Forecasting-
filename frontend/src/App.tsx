import { useState } from "react";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";

type Screen = "landing" | "login" | "dashboard";

interface User {
  email: string;
  fullName: string;
  role: string;
  token: string;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [user, setUser] = useState<User | null>(null);

  const handleLoginSuccess = (u: User) => {
    setUser(u);
    setScreen("dashboard");
  };

  const handleLogout = () => {
    setUser(null);
    setScreen("landing");
  };

  if (screen === "landing") {
    return <LandingPage onLogin={() => setScreen("login")} />;
  }

  if (screen === "login") {
    return <LoginPage onSuccess={handleLoginSuccess} />;
  }

  if (screen === "dashboard" && user) {
    return <Dashboard user={user} onLogout={handleLogout} />;
  }

  return null;
}