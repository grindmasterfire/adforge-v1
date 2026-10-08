import React from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useBrain } from '../../logic/brainfile';
import { loginWithGoogle, auth } from '../../logic/firebase';
import { ViewState } from '../../types';
import LoginBackdrop from './molecules/LoginBackdrop';
import LoginPanel from './organisms/LoginPanel';

/**
 * LOGIN_SWITCHBOARD
 * Role: Auth Handshake Coordinator
 * Architecture: Backdrop + Logic Panel + Secret Override
 */
const Login: React.FC = () => {
  const { setView } = useBrain();

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
      setView(ViewState.MAINNAV);
    } catch (_error) {
      // Login errors surface via Firebase UI — no console leak
    }
  };

  const handleDevLogin = async () => {
    const email = import.meta.env.VITE_DEV_EMAIL;
    const password = import.meta.env.VITE_DEV_PASSWORD;
    if (!email || !password) return;
    await signInWithEmailAndPassword(auth, email, password);
  };

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center relative overflow-hidden font-sans bg-black">
      <LoginBackdrop />

      {/* PRIMARY ORCHESTRATION */}
      <LoginPanel
        onLogin={handleLogin}
      />

      {import.meta.env.DEV && (
        <button
          onClick={handleDevLogin}
          className="text-xs text-white/20 mt-2 underline"
        >
          DEV LOGIN
        </button>
      )}

    </div>
  );
};

export default Login;