import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(
        err.response?.data?.error?.message ||
        'Login failed. Please check your credentials and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-0 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 rounded-ui-lg border border-line-0 bg-bg-1 p-8 shadow-ui-card-strong backdrop-blur-xl">
        <div className="text-center">
          <span className="font-display text-3xl font-extrabold tracking-tighter2 text-text-0">
            Gym<span className="text-accent-0 font-black">Begin</span>
          </span>
          <p className="mt-2 text-sm text-text-2">
            Welcome back. Let's hit today's targets.
          </p>
        </div>

        {error && (
          <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">
            {error}
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label htmlFor="email-address" className="block text-sm font-semibold text-text-1">
                Email Address
              </label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full h-11 rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 placeholder-text-2 shadow-sm focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-text-1">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full h-11 rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 placeholder-text-2 shadow-sm focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full h-11 items-center justify-center rounded-ui-sm border border-line-0 bg-accent-0 text-bg-0 font-bold hover:opacity-90 active:scale-95 transition-all duration-120 shadow-ui-button disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-bg-0 border-t-transparent"></div>
              ) : (
                'Login'
              )}
            </button>
          </div>
        </form>

        <div className="text-center text-sm text-text-2">
          New to GymBegin?{' '}
          <Link to="/register" className="font-semibold text-accent-0 hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
