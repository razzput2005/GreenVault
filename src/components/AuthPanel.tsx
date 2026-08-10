import React, { useState } from 'react';
import type { Credentials, RegisterPayload } from '../types';

type AuthPanelProps = {
  loading: boolean;
  onLogin: (payload: Credentials) => Promise<void>;
  onRegister: (payload: RegisterPayload) => Promise<void>;
};

const registerInitialState: RegisterPayload = {
  name: '',
  email: '',
  password: '',
  education: '',
  hobbies: '',
  bio: ''
};

export const AuthPanel = ({ loading, onLogin, onRegister }: AuthPanelProps) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginForm, setLoginForm] = useState<Credentials>({
    email: '',
    password: ''
  });
  const [registerForm, setRegisterForm] = useState<RegisterPayload>(registerInitialState);
  const [error, setError] = useState('');

  const submitLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      setError('');
      await onLogin(loginForm);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to login.');
    }
  };

  const submitRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      setError('');
      await onRegister(registerForm);
      setRegisterForm(registerInitialState);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    }
  };

  return (
    <section id="auth" className="section-shell section-shell--tight">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-10 col-xl-8">
            <div className="auth-card auth-card--strong reveal reveal-delay">
              <div className="auth-toggle">
                <button className={mode === 'login' ? 'active' : ''} type="button" onClick={() => setMode('login')}>
                  Login
                </button>
                <button className={mode === 'register' ? 'active' : ''} type="button" onClick={() => setMode('register')}>
                  Register
                </button>
              </div>

              <div className="auth-card__header">
                <h2>{mode === 'login' ? 'Welcome Back' : 'Create Your Account'}</h2>
                <p>
                  {mode === 'login'
                    ? 'Login to open your dashboard and manage your files.'
                    : 'Create a new account to access the secure portal.'}
                </p>
              </div>

              {error ? <div className="alert alert-danger py-2">{error}</div> : null}

              {mode === 'login' ? (
                <form className="row g-3" onSubmit={submitLogin}>
                  <div className="col-12">
                    <label className="form-label">Email</label>
                    <input
                      className="form-control form-control-lg"
                      type="email"
                      value={loginForm.email}
                      onChange={(event) => setLoginForm((current) => ({ ...current, email: event.target.value }))}
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Password</label>
                    <input
                      className="form-control form-control-lg"
                      type="password"
                      value={loginForm.password}
                      onChange={(event) => setLoginForm((current) => ({ ...current, password: event.target.value }))}
                      placeholder="Enter your password"
                      required
                    />
                  </div>
                  <div className="col-12">
                    <button className="btn btn-success btn-lg w-100" disabled={loading} type="submit">
                      {loading ? 'Checking...' : 'Login'}
                    </button>
                  </div>
                  <div className="col-12 text-center">
                    <button className="forgot-password-link" type="button">
                      Forgot password?
                    </button>
                  </div>
                </form>
              ) : (
                <form className="row g-3" onSubmit={submitRegister}>
                  <div className="col-md-6">
                    <label className="form-label">Full name</label>
                    <input
                      className="form-control"
                      value={registerForm.name}
                      onChange={(event) => setRegisterForm((current) => ({ ...current, name: event.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Email</label>
                    <input
                      className="form-control"
                      type="email"
                      value={registerForm.email}
                      onChange={(event) => setRegisterForm((current) => ({ ...current, email: event.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Password</label>
                    <input
                      className="form-control"
                      type="password"
                      value={registerForm.password}
                      onChange={(event) => setRegisterForm((current) => ({ ...current, password: event.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Education</label>
                    <input
                      className="form-control"
                      value={registerForm.education}
                      onChange={(event) => setRegisterForm((current) => ({ ...current, education: event.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Hobbies</label>
                    <input
                      className="form-control"
                      value={registerForm.hobbies}
                      onChange={(event) => setRegisterForm((current) => ({ ...current, hobbies: event.target.value }))}
                      placeholder="Photography, reading, music"
                      required
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Bio</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      value={registerForm.bio}
                      onChange={(event) => setRegisterForm((current) => ({ ...current, bio: event.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-12">
                    <button className="btn btn-success w-100" disabled={loading} type="submit">
                      {loading ? 'Creating...' : 'Create account'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
