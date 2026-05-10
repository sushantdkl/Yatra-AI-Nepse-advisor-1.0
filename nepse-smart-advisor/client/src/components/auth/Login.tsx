import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Login: React.FC = () => {
  const { login, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm bg-[#0B1520] border border-white/10 rounded-xl p-6 space-y-4"
      >
        <h1 className="text-xl font-semibold mb-2">Login</h1>
        {error && <div className="text-sm text-red-400">{error}</div>}
        <div className="space-y-1 text-sm">
          <label className="block text-gray-300">Email</label>
          <input
            type="email"
            className="w-full bg-[#050B10] border border-white/10 rounded px-3 py-2 text-sm"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1 text-sm">
          <label className="block text-gray-300">Password</label>
          <input
            type="password"
            className="w-full bg-[#050B10] border border-white/10 rounded px-3 py-2 text-sm"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-accent hover:bg-blue-500 rounded py-2 text-sm font-medium disabled:opacity-60"
        >
          {loading ? 'Signing in...' : 'Login'}
        </button>
        <p className="text-xs text-gray-400 mt-2">
          No account?{' '}
          <Link to="/register" className="text-accent">
            Register
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Login;
