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
    } catch (error: any) {
      // A closed or blocked Google window used to fail silently
      if (error?.code !== 'auth/popup-closed-by-user' && error?.code !== 'auth/cancelled-popup-request') {
        window.alert(error?.code === 'auth/popup-blocked'
          ? 'Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.'
          : 'Sign-in failed. Check your connection and try again.');
      }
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