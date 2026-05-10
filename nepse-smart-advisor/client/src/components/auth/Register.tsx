import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Register: React.FC = () => {
  const { register, loading } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await register(name, email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm bg-[#0B1520] border border-white/10 rounded-xl p-6 space-y-4"
      >
        <h1 className="text-xl font-semibold mb-2">Register</h1>
        {error && <div className="text-sm text-red-400">{error}</div>}
        <div className="space-y-1 text-sm">
          <label className="block text-gray-300">Name</label>
          <input
            className="w-full bg-[#050B10] border border-white/10 rounded px-3 py-2 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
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
          {loading ? 'Creating account...' : 'Register'}
        </button>
        <p className="text-xs text-gray-400 mt-2">
          Already have an account?{' '}
          <Link to="/login" className="text-accent">
            Login
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Register;
