import React from 'react';
import { useBrain } from '../../logic/brainfile';
import { loginWithGoogle } from '../../logic/firebase';
import { ViewState } from '../../types';
import LoginBackdrop from './molecules/LoginBackdrop';
import LoginPanel from './organisms/LoginPanel';
import ArchitectOverride from './organisms/ArchitectOverride';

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
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center relative overflow-hidden font-sans bg-black">
      <LoginBackdrop />

      {/* PRIMARY ORCHESTRATION */}
      <LoginPanel 
        onLogin={handleLogin}
        headerNode={<ArchitectOverride />}
      />


    </div>
  );
};

export default Login;