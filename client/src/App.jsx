import { Routes, Route } from 'react-router-dom';
import { useAuth } from './AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';

function Placeholder() {
  const { user, logout } = useAuth();
  return (
    <div>
      <p>Hello, {user.name}</p>
      <button onClick={logout}>Log out</button>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<ProtectedRoute><Placeholder /></ProtectedRoute>} />
    </Routes>
  );
}