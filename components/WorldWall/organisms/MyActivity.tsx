import React, { useState, useEffect } from 'react';
import { collectionGroup, query, where, orderBy, limit, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../logic/firebase';
import { useBrain } from '../../../logic/brainfile';

type ActivityTab = 'APPLICATIONS' | 'FRIENDS' | 'FOLLOWING' | 'SEE LESS' | 'BLOCKS';

const MyActivity: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActivityTab>('APPLICATIONS');
  const [mentions] = useState<string[]>(['T1']); // Thread IDs with unread mentions

  const { acolyte } = useBrain();

  // Dynamic state arrays powered by live Firestore queries
  const [apps, setApps] = useState<any[]>([]);
  const [following, setFollowing] = useState<any[]>([]);

  // Canon Constraint Check: AdForge friends system does not exist in canon.
  // Replace the hardcoded friends array with an empty array.
  // Marked as a placeholder for future roadmap development.
  const friends: any[] = [];

  // Live Query 1: Incoming user applications
  useEffect(() => {
    if (!acolyte?.uid) {
      setApps([]);
      return;
    }

    // Query application documents globally across all crews' applications subcollections
    // where applicant uid matches the current user's profile ID
    const qApps = query(
      collectionGroup(db, 'applications'),
      where('uid', '==', acolyte.uid)
    );

    const unsubscribe = onSnapshot(qApps, (snapshot) => {
      const loaded = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          type: 'CREW', // Use standard CREW type mapping
          alias: data.alias || 'Acolyte',
          hash: data.crew_id ? `#${data.crew_id.slice(0, 7).toUpperCase()}` : '#PENDING',
          serial: data.crew_id ? `U-${data.crew_id.slice(0, 4)}-${doc.id.slice(0, 3)}` : 'PENDING'
        };
      });
      setApps(loaded);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'world_wall/collectionGroup/applications');
    });

    return () => unsubscribe();
  }, [acolyte?.uid]);

  // Live Query 2: World Wall threads/signals current user has posted in
  useEffect(() => {
    if (!acolyte?.uid) {
      setFollowing([]);
      return;
    }

    // Query posts globally across all boards where uid matching active acolyte is present
    const qPosts = query(
      collectionGroup(db, 'posts'),
      where('uid', '==', acolyte.uid),
      orderBy('timestamp', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(qPosts, (snapshot) => {
      const loaded = snapshot.docs.map((doc) => {
        const data = doc.data();
        let ts = Date.now();
        if (data.timestamp) {
          if (typeof data.timestamp.toMillis === 'function') {
            ts = data.timestamp.toMillis();
          } else if (typeof data.timestamp === 'number') {
            ts = data.timestamp;
          } else if (data.timestamp.seconds) {
            ts = data.timestamp.seconds * 1000;
          }
        }
        const timeStr = new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        
        return {
          id: doc.id,
          board: data.boardId ? `/${data.boardId.toUpperCase()}/` : '/WORLD/',
          title: data.content && data.content.length > 40 ? `${data.content.slice(0, 40)}...` : data.content || 'UNTITLED_SIGNAL',
          timestamp: timeStr
        };
      });
      setFollowing(loaded);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'world_wall/collectionGroup/posts');
    });

    return () => unsubscribe();
  }, [acolyte?.uid]);

  return (
    <div className="flex flex-col gap-6 font-mono animate-in fade-in duration-700 pb-20">
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {(['APPLICATIONS', 'FRIENDS', 'FOLLOWING', 'SEE LESS', 'BLOCKS'] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)} className={`px-6 py-3 text-[10px] font-black uppercase tracking-widest transition-all rounded-[8px] border ${activeTab === t ? 'bg-white text-black border-white' : 'bg-black/40 border-white/5 text-white/30'}`}>{t}</button>
        ))}
      </div>
      <div className="min-h-[500px]">
        {activeTab === 'APPLICATIONS' && (
          <div className="flex flex-col gap-3">
            {apps.map(app => (
              <div key={app.id} className="bg-black/60 border border-white/20 rounded-[12px] p-5 flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-black text-white uppercase">{app.alias} | <span className="text-white/40">{app.hash}</span></span>
                  <span className="text-[8px] text-white/30 uppercase font-bold italic">{app.type} INVITATION</span>
                </div>
                <button className="bg-[#FF5E00] text-white px-6 py-2 rounded-[6px] text-[9px] font-black uppercase shadow-xl active:scale-95">ACCEPT</button>
              </div>
            ))}
          </div>
        )}
        {activeTab === 'FOLLOWING' && (
          <div className="flex flex-col gap-2">
            {following.map(t => {
              const hasMention = mentions.includes(t.id);
              return (
                <div key={t.id} className={`border border-[#D32F2F] p-5 rounded-[12px] flex items-center justify-between cursor-pointer group transition-all ${hasMention ? 'bg-[#FFF200] animate-mention-pulse text-black' : 'bg-black/40 text-white hover:bg-[#D32F2F]/5'}`}>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black uppercase tracking-widest">{t.title}</span>
                      {hasMention && <span className="bg-black text-[#FFF200] px-1.5 py-0.5 rounded text-[7px] font-black uppercase">MENTION</span>}
                    </div>
                    <span className={`text-[8px] uppercase font-black ${hasMention ? 'text-black/60' : 'text-white/30'}`}>{t.board} | LAST ACTIVITY: {t.timestamp}</span>
                  </div>
                  <button className={`text-[8px] font-black uppercase tracking-widest ${hasMention ? 'text-black/40 hover:text-black' : 'text-white/20 hover:text-white'}`}>UNFOLLOW</button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <style>{`
        @keyframes mentionPulse {
          0% { background-color: #FFF200; }
          50% { background-color: #FFD600; }
          100% { background-color: #FFF200; }
        }
        .animate-mention-pulse { animation: mentionPulse 1s infinite ease-in-out; }
      `}</style>
    </div>
  );
};

export default MyActivity;
