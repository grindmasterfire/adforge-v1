import React from 'react';
import RoomShell from '../RoomShell';
import { ClanBridge } from './ClanBridge';

/**
 * CLANS_ENTRY
 * Decomposed and re-soldered to resolve nav-collision.
 */
const Clans: React.FC = () => {
  return (
    <RoomShell title="CLANS">
      <ClanBridge />
    </RoomShell>
  );
};

export default Clans;
