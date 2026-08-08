import React from 'react';
import { useBrain } from '../../logic/brainfile';

/**
 * SignOutButton
 * Purpose: Explicit session-termination control, rendered top-right of the
 * Profile room header via RoomShell's headerAction slot.
 */
const SignOutButton: React.FC = () => {
  const { logout } = useBrain();

  return (
    <button
      onClick={logout}
      className="flex items-center justify-center px-3 h-8 border border-[#D32F2F] text-[#D32F2F] text-[9px] font-black uppercase tracking-widest hover:bg-[#D32F2F] hover:text-white transition-all active:scale-95 font-mono"
    >
      Sign Out
    </button>
  );
};

export default SignOutButton;
