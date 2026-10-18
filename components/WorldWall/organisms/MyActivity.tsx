import React, { useState, useEffect } from 'react';
import { collectionGroup, collection, query, where, orderBy, limit, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../logic/firebase';
import { useBrain } from '../../../logic/brainfile';

type ActivityTab = 'APPLICATIONS' | 'FRIENDS' | 'FOLLOWING' | 'SEE LESS' | 'BLOCKS';

// Normalize any Firestore timestamp shape to milliseconds
const normalizeTs = (ts: any): number =>
  ts?.toMillis?.() ?? (ts?.seconds ? ts.seconds * 1000 : typeof ts === 'number' ? ts : Date.now());

const MyActivity: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActivityTab>('APPLICATIONS');
  const { acolyte, acceptApplication } = useBrain();
  const [apps, setApps] = useState<any[]>([]);
  const [following, setFollowing] = useState<any[]>([]);
  const [blocks, setBlocks] = useState<string[]>([]);
  const [mutes, setMutes] = useState<{ uid: string; expiry: number }[]>([]);
  const mentions: string[] = []; // Mention badge system reserved for future notification build-out

  // Live Query 1: Crew applications where this user is the applicant or crew leader
  useEffect(() => {
    if (!acolyte?.uid) { setApps([]); return; }
    const q = query(collectionGroup(db, 'applications'), where('uid', '==', acolyte.uid));
    const unsub = onSnapshot(q, (snap) => {
      setApps(snap.docs.map(doc => {
        const d = doc.data();
        return {
          id: doc.id,
          type: 'CREW',
          alias: d.alias || 'Acolyte',
          hash: d.crew_id ? `#${d.crew_id.slice(0, 7).toUpperCase()}` : '#PENDING',
        };
      }));
    }, (err) => handleFirestoreError(err, OperationType.GET, 'collectionGroup/applications'));
    return () => unsub();
  }, [acolyte?.uid]);

  // Live Query 2: World Wall posts authored by this user (most recent 20)
  useEffect(() => {
    if (!acolyte?.uid) { setFollowing([]); return; }
    const q = query(collectionGroup(db, 'posts'), where('uid', '==', acolyte.uid), orderBy('timestamp', 'desc'), limit(20));
    const unsub = onSnapshot(q, (snap) => {
      setFollowing(snap.docs.map(doc => {
        const d = doc.data();
        const timeStr = new Date(normalizeTs(d.timestamp)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        return {
          id: doc.id,
          board: d.boardId ? `/${d.boardId.toUpperCase()}/` : '/WORLD/',
          title: d.content && d.content.length > 40 ? `${d.content.slice(0, 40)}...` : d.content || 'UNTITLED_SIGNAL',
          timestamp: timeStr,
        };
      }));
    }, (err) => handleFirestoreError(err, OperationType.GET, 'collectionGroup/posts'));
    return () => unsub();
  }, [acolyte?.uid]);

  // Live Query 3: Blocked acolyte UIDs — users/{uid}/blocks subcollection (doc IDs = blocked UIDs)
  useEffect(() => {
    if (!acolyte?.uid) { setBlocks([]); return; }
    const unsub = onSnapshot(collection(db, 'users', acolyte.uid, 'blocks'),
      (snap) => setBlocks(snap.docs.map(d => d.id)), () => {});
    return () => unsub();
  }, [acolyte?.uid]);

  // Live Query 4: Muted acolytes — users/{uid}/mutes subcollection, each doc has expiry timestamp
  useEffect(() => {
    if (!acolyte?.uid) { setMutes([]); return; }
    const unsub = onSnapshot(collection(db, 'users', acolyte.uid, 'mutes'),
      (snap) => setMutes(snap.docs.map(d => ({ uid: d.id, expiry: d.data().expiry || 0 }))), () => {});
    return () => unsub();
  }, [acolyte?.uid]);

  return (
    <div className="flex flex-col gap-6 font-mono animate-in fade-in duration-700 pb-20">
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {(['APPLICATIONS', 'FRIENDS', 'FOLLOWING', 'SEE LESS', 'BLOCKS'] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={`px-6 py-3 text-[10px] font-black uppercase tracking-widest transition-all rounded-[8px] border ${activeTab === t ? 'bg-white text-black border-white' : 'bg-black/40 border-white/5 text-white/65'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="min-h-[500px]">
        {activeTab === 'APPLICATIONS' && (
          <div className="flex flex-col gap-3">
            {apps.length === 0 && <div className="py-20 text-center opacity-10 text-xs font-black uppercase tracking-[1em]">NO PENDING APPLICATIONS</div>}
            {apps.map(app => (
              <div key={app.id} className="bg-black/60 border border-white/20 rounded-[12px] p-5 flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-black text-white uppercase">{app.alias} | <span className="text-white/75">{app.hash}</span></span>
                  <span className="text-[8px] text-white/65 uppercase font-bold italic">{app.type} INVITATION</span>
                </div>
                {/* acceptApplication wires to acceptCrewApplication Cloud Function via socialSlice */}
                <button onClick={() => acceptApplication(app.id)} className="bg-[#FF5E00] text-white px-6 py-2 rounded-[6px] text-[9px] font-black uppercase shadow-xl active:scale-95">ACCEPT</button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'FRIENDS' && (
          <div className="py-20 text-center opacity-10 text-xs font-black uppercase tracking-[1em]">FRIENDS SYSTEM — COMING SOON</div>
        )}

        {activeTab === 'FOLLOWING' && (
          <div className="flex flex-col gap-2">
            {following.length === 0 && <div className="py-20 text-center opacity-10 text-xs font-black uppercase tracking-[1em]">NO SIGNALS FOLLOWED</div>}
            {following.map(t => {
              const hasMention = mentions.includes(t.id);
              return (
                <div key={t.id} className={`border border-[#D32F2F] p-5 rounded-[12px] flex items-center justify-between cursor-pointer group transition-all ${hasMention ? 'bg-[#FFF200] animate-mention-pulse text-black' : 'bg-black/40 text-white hover:bg-[#D32F2F]/5'}`}>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black uppercase tracking-widest">{t.title}</span>
                      {hasMention && <span className="bg-black text-[#FFF200] px-1.5 py-0.5 rounded text-[7px] font-black uppercase">MENTION</span>}
                    </div>
                    <span className={`text-[8px] uppercase font-black ${hasMention ? 'text-black/60' : 'text-white/65'}`}>{t.board} | LAST ACTIVITY: {t.timestamp}</span>
                  </div>
                  <button className={`text-[8px] font-black uppercase tracking-widest ${hasMention ? 'text-black/40 hover:text-black' : 'text-white/60 hover:text-white'}`}>UNFOLLOW</button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'SEE LESS' && (
          <div className="flex flex-col gap-3">
            {mutes.length === 0 && <div className="py-20 text-center opacity-10 text-xs font-black uppercase tracking-[1em]">NO MUTED ACOLYTES</div>}
            {mutes.map(m => (
              <div key={m.uid} className="bg-black/60 border border-white/10 rounded-[12px] p-5 flex items-center justify-between">
                <span className="text-[11px] font-black text-white/60 uppercase">{m.uid.slice(0, 12).toUpperCase()}</span>
                <span className="text-[9px] text-white/65 uppercase font-bold">MUTED UNTIL {new Date(m.expiry).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'BLOCKS' && (
          <div className="flex flex-col gap-3">
            {blocks.length === 0 && <div className="py-20 text-center opacity-10 text-xs font-black uppercase tracking-[1em]">NO BLOCKED ACOLYTES</div>}
            {blocks.map(uid => (
              <div key={uid} className="bg-black/60 border border-[#D32F2F]/20 rounded-[12px] p-5 flex items-center justify-between">
                <span className="text-[11px] font-black text-white/60 uppercase">{uid.slice(0, 12).toUpperCase()}</span>
                <span className="text-[9px] text-[#D32F2F]/60 uppercase font-bold">BLOCKED</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <style>{`
        @keyframes mentionPulse { 0% { background-color: #FFF200; } 50% { background-color: #FFD600; } 100% { background-color: #FFF200; } }
        .animate-mention-pulse { animation: mentionPulse 1s infinite ease-in-out; }
      `}</style>
    </div>
  );
};

export default MyActivity;
