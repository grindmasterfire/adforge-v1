import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../../../logic/firebase';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { useBrain } from '../../../logic/brainfile';
import { gembotSentinel } from '../../../logic/sentinel';
import CommunityMark, { MarkData } from './CommunityMark';
import IntelSolder from './IntelSolder';
import { AcolyteData } from '../../../types';

interface Outpost {
  id: string;
  name: string;
  marks: MarkData[];
}

interface CommunityNotesHubProps {
  acolyte: AcolyteData | null;
}

/**
 * B_CLASS_SPONSORS
 * Simplified human-nomenclature header.
 */
const CommunityNotesHub: React.FC<CommunityNotesHubProps> = ({ acolyte: propAcolyte }) => {
  // Retrieve live acolyte registry details from state provider
  const { acolyte: brainAcolyte } = useBrain();
  const acolyte = brainAcolyte || propAcolyte;

  // Track loaded B-class outposts core list
  const [outposts, setOutposts] = useState<Outpost[]>([]);
  // Track live real-time marks subcollections index
  const [marksMap, setMarksMap] = useState<Record<string, MarkData[]>>({});

  // Real-time sync of B-class outposts main directory
  useEffect(() => {
    const q = collection(db, 'offerwall_intel');
    const unsubscribeOutposts = onSnapshot(q, (snapshot) => {
      const list: Outpost[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        list.push({
          id: docSnap.id,
          name: data.name || docSnap.id,
          marks: data.marks || []
        });
      });
      setOutposts(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'offerwall_intel');
    });

    return () => unsubscribeOutposts();
  }, []);

  // Listen to marks subcollection transitions for each loaded outpost
  const outpostIds = outposts.map((o) => o.id).join(',');
  useEffect(() => {
    if (outposts.length === 0) return;

    const unsubscribes = outposts.map((outpost) => {
      const marksColRef = collection(db, 'offerwall_intel', outpost.id, 'marks');
      const q = query(marksColRef, orderBy('timestamp', 'desc'));

      return onSnapshot(q, (subSnapshot) => {
        const subMarks: MarkData[] = [];
        subSnapshot.forEach((docSnap) => {
          const mData = docSnap.data();
          subMarks.push({
            alias: mData.alias || 'Anonymous',
            role: mData.role || 'Acolyte',
            isTop100: mData.isTop100 || false,
            intel: mData.intel || ''
          });
        });
        setMarksMap((prev) => ({
          ...prev,
          [outpost.id]: subMarks
        }));
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `offerwall_intel/${outpost.id}/marks`);
      });
    });

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [outpostIds]);

  // Aggregate static document marks array fields with real-time subcollection snapshots
  const outpostsWithMarks = outposts.map((o) => {
    const subMarks = marksMap[o.id];
    return {
      ...o,
      marks: subMarks !== undefined && subMarks.length > 0 ? subMarks : o.marks
    };
  });

  // Safe insertion of a new dossier mark validated through Gembot filter
  const handlePostMark = async (outpostId: string, intel: string) => {
    if (!acolyte) return;

    // Filter submitted input in a strict public context
    const filterRes = gembotSentinel(intel, 'PUBLIC');
    if (!filterRes.allowed) {
      // Reject violating entries silently per protocol specs
      return;
    }

    try {
      const marksColRef = collection(db, 'offerwall_intel', outpostId, 'marks');
      await addDoc(marksColRef, {
        alias: acolyte.alias,
        role: acolyte.role,
        intel: intel,
        timestamp: serverTimestamp(),
        isTop100: acolyte.isTop100 || false
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `offerwall_intel/${outpostId}/marks`);
    }
  };

  return (
    <section className="flex flex-col gap-6 font-mono pb-20">
      <div className="flex items-center gap-3 px-2">
        <div className="w-2.5 h-2.5 bg-[#FFD600] rounded-sm"></div>
        <h4 className="text-[14px] font-black uppercase tracking-[0.5em] text-[#FFD600] italic">B-CLASS SPONSORS</h4>
      </div>
      
      <div className="grid grid-cols-1 gap-10"> {/* Breakpoint removed — mobile-only at 375px, no responsive variants */}
        {outpostsWithMarks.map((outpost) => (
          <div key={outpost.id} className="bg-[#21222C]/80 border border-[#D32F2F]/40 rounded-[12px] p-8 flex flex-col gap-8 shadow-2xl transition-all hover:border-[#D32F2F]">
            <div className="flex justify-between items-center border-b border-white/5 pb-6">
              <div className="flex flex-col">
                <span className="text-[12px] text-[#FFD600] uppercase font-black tracking-widest">{outpost.name}</span>
                <span className="text-[8px] text-white/30 uppercase font-black mt-1">VERIFIED_LINK</span>
              </div>
              <div className="bg-[#D32F2F]/10 border border-[#D32F2F]/30 px-4 py-2 rounded-[4px] shadow-[0_0_15px_rgba(211,47,47,0.2)]">
                <span className="text-[9px] text-[#D32F2F] font-black uppercase tracking-widest animate-pulse">GEMBOT VERIFIED</span>
              </div>
            </div>
            
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                {outpost.marks.map((mark, midx) => (
                  <CommunityMark key={midx} mark={mark} />
                ))}
              </div>
            </div>

            <IntelSolder 
              acolyte={acolyte} 
              onPostMark={(intel) => handlePostMark(outpost.id, intel)} 
            />
            
            <button className="w-full bg-[#D32F2F] hover:bg-red-700 text-[#FAFAFA] font-black py-6 uppercase text-[11px] tracking-[0.5em] rounded-[10px] border-b-4 border-red-950 transition-all active:scale-95 shadow-2xl">
              [ EXPLORE ROUTE ]
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CommunityNotesHub;