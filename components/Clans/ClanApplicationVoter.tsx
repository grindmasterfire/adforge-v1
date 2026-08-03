import React, { useState, useEffect } from 'react';
import { useBrain } from '../../logic/brainfile';
import { db } from '../../logic/firebase';
import { collection, query, where, onSnapshot } from '@firebase/firestore';
import { ClanCrewApplication } from '../../types';

interface ClanApplicationVoterProps {
  clanId: string;
}

export const ClanApplicationVoter: React.FC<ClanApplicationVoterProps> = ({ clanId }) => {
  const { acolyte, voteOnClanApplication } = useBrain();
  const [apps, setApps] = useState<ClanCrewApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isFounder = acolyte?.role === 'Founder' || acolyte?.isArchitect;
  const isMemberOfThisClan = acolyte?.clan_id === clanId || acolyte?.isArchitect;

  useEffect(() => {
    if (!clanId) return;
    const appsRef = collection(db, "clans", clanId, "applications");
    const q = query(appsRef, where("status", "==", "PENDING"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ClanCrewApplication[];
      setApps(data);
      setIsLoading(false);
    }, (error) => {
      console.error("[CLAN_APPS_LOAD_ERROR]", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [clanId]);

  const handleVote = async (appId: string, vote: boolean) => {
    setActionId(appId);
    setErrorMsg(null);
    try {
      await voteOnClanApplication(clanId, appId, vote);
    } catch (error: any) {
      console.error("[VOTE_ERROR]", error);
      setErrorMsg(error?.message || 'VOTE_FAILED');
    } finally {
      setActionId(null);
    }
  };

  if (!isMemberOfThisClan) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="p-8 text-center font-mono text-[10px] text-white/30 uppercase tracking-widest leading-loose">
        RETRIEVING DIPLOMATIC APPLICATIONS...
      </div>
    );
  }

  if (apps.length === 0) {
    return (
      <div className="p-8 bg-black/20 border border-white/5 rounded-[12px] text-center font-mono text-[10px] text-white/30 uppercase tracking-widest leading-loose">
        No pending alliance treaties detected.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 font-mono w-full" id="clan-apps-voter-panel">
      <div className="flex items-center gap-3 border-l-4 border-[#FFD600] px-4 py-1">
        <h3 className="text-sm font-black text-white uppercase tracking-widest">PENDING_ALLIANCE_TREATIES</h3>
        <span className="bg-[#FFD600]/10 text-[#FFD600] text-[8px] font-black px-2 py-0.5 rounded-full">
          {apps.length} ACTIVE
        </span>
      </div>

      {errorMsg && (
        <div className="bg-[#D32F2F]/10 border border-[#D32F2F] p-4 rounded-[8px] text-center">
          <p className="text-[10px] font-black text-[#D32F2F] uppercase tracking-wider">⚠️ VOTE EXCLUSION PROTOCOL</p>
          <p className="text-white/60 text-[8px] uppercase tracking-widest mt-1">{errorMsg}</p>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {apps.map((app) => {
          const hasVoted = app.voter_uids?.includes(acolyte?.uid || '');
          const isPending = actionId === app.id;

          return (
            <div key={app.id} className="bg-black/40 border border-white/10 p-6 rounded-[12px] flex flex-col gap-4 shadow-inner">
              <div className="flex justify-between items-start border-b border-white/5 pb-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-white/30 uppercase font-bold tracking-widest">APPLYING_CREW</span>
                  <span className="text-sm font-black text-[#FFD700] uppercase">{app.crew_name}</span>
                </div>
                <div className="flex flex-col text-right gap-0.5">
                  <span className="text-[9px] text-white/30 uppercase font-bold tracking-widest">VOTE_TALLY</span>
                  <div className="flex gap-3 text-[10px] font-bold">
                    <span className="text-green-500">FOR: {app.votes_for || 0}</span>
                    <span className="text-[#D32F2F]">AGAINST: {app.votes_against || 0}</span>
                  </div>
                </div>
              </div>

              <div className="bg-black/50 p-4 border border-white/5 rounded-[8px]">
                <p className="text-[9px] text-white/30 uppercase font-bold tracking-widest mb-1.5">TREATY_PROPOSAL_STATEMENT</p>
                <p className="text-[11px] text-[#FAFAFA]/80 uppercase leading-relaxed font-mono whitespace-pre-wrap">
                  {app.statement || 'NO STATEMENT PROVIDED'}
                </p>
              </div>

              {isFounder ? (
                <div className="flex gap-4">
                  {hasVoted ? (
                    <div className="w-full text-center py-3 bg-white/5 border border-white/10 rounded-[6px] text-[10px] font-black text-white/40 uppercase tracking-widest">
                      [ ✓ DIPLOMATIC_BALLOT_CAST ]
                    </div>
                  ) : (
                    <>
                      <button
                        onClick={() => handleVote(app.id, true)}
                        disabled={isPending}
                        className="flex-1 py-3 bg-green-950/40 hover:bg-green-700/30 border border-green-500/30 text-green-400 font-black text-[10px] uppercase rounded-[8px] tracking-widest transition-all active:scale-95 disabled:opacity-40 font-mono"
                      >
                        {isPending ? 'TRANSMITTING...' : '[ SIGN_TREATY_YES ]'}
                      </button>
                      <button
                        onClick={() => handleVote(app.id, false)}
                        disabled={isPending}
                        className="flex-1 py-3 bg-red-950/40 hover:bg-red-700/30 border border-red-500/30 text-red-400 font-black text-[10px] uppercase rounded-[8px] tracking-widest transition-all active:scale-95 disabled:opacity-40 font-mono"
                      >
                        {isPending ? 'TRANSMITTING...' : '[ DECLINE_TREATY_NO ]'}
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="text-[9px] text-white/30 text-center uppercase tracking-widest italic">
                  ONLY CREW KINGS (FOUNDERS) OF DOCKED MEMBER UNITS HOLD TREATY SIGNATORY POWER.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
