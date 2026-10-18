import React from 'react';
import { useBrain } from '../../logic/brainfile';
import { loginWithGoogle } from '../../logic/firebase';
import { ViewState } from '../../types';
import LoginBackdrop from './molecules/LoginBackdrop';
import LoginPanel from './organisms/LoginPanel';

/**
 * LOGIN_SWITCHBOARD
 * Role: Auth Handshake Coordinator
 * Architecture: Backdrop + Logic Panel (Google sign-in only)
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

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center relative overflow-hidden font-sans bg-black">
      <LoginBackdrop />

      {/* PRIMARY ORCHESTRATION */}
      <LoginPanel
        onLogin={handleLogin}
      />


    </div>
  );
};

export default Login;