import React, { useEffect, useState } from 'react';
import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

interface Mark { id: string; author: string; role: string; isKnight?: boolean; intel: string }

interface BClassMarksProps {
  outpostId: string;
  acolyte: any;
}

const ROLE_COLOR: Record<string, string> = { Founder: 'text-[#FFD600]', Sergeant: 'text-[#D32F2F]' };

/**
 * BClassMarks — Community Marks on one B-Class outpost
 * Doc (concerning b-class): the elite hierarchy — Sergeants, Knights and
 * Founders — leave signed vouches ("STABLE SIGNAL. I BANKED $20 HERE TODAY.")
 * so members know which routes are hot or dry. Rules enforce who may post and
 * that the signature is the poster's own.
 */
export const BClassMarks: React.FC<BClassMarksProps> = ({ outpostId, acolyte }) => {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [intel, setIntel] = useState('');
  const [busy, setBusy] = useState(false);
  const canMark = !!acolyte && (acolyte.role === 'Founder' || acolyte.role === 'Sergeant' || acolyte.isKnight === true);

  useEffect(() => {
    const q = query(collection(db, 'b_class_outposts', outpostId, 'marks'), orderBy('created_at', 'desc'), limit(10));
    const unsub = onSnapshot(q, (snap) => {
      setMarks(snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<Mark, 'id'>) })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `b_class_outposts/${outpostId}/marks`));
    return () => unsub();
  }, [outpostId]);

  const post = async () => {
    const text = intel.trim().slice(0, 140);
    if (!text || busy) return;
    setBusy(true);
    try {
      await addDoc(collection(db, 'b_class_outposts', outpostId, 'marks'), {
        uid: acolyte.uid, author: acolyte.alias, role: acolyte.role, isKnight: acolyte.isKnight === true,
        intel: text, created_at: serverTimestamp()
      });
      setIntel('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `b_class_outposts/${outpostId}/marks`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[9px] text-white/75 uppercase font-black tracking-[0.3em] px-1">Community Marks</span>
      {marks.length === 0 && <span className="text-[10px] text-white/60 px-1">No marks yet.</span>}
      {marks.map(m => (
        <div key={m.id} className="bg-black/60 p-4 rounded-[12px] border border-[#FFF200]/20 flex flex-col gap-2">
          <span className={`text-[10px] font-black uppercase tracking-widest font-mono ${ROLE_COLOR[m.role] || 'text-[#FFF200]'}`}>
            [{(m.isKnight ? 'Knight' : m.role).toUpperCase()}] {m.author}
          </span>
          <p className="text-[12px] text-white/80 leading-relaxed italic font-mono uppercase tracking-wide">"{m.intel}"</p>
        </div>
      ))}
      {canMark && (
        <div className="flex flex-col gap-2">
          <input value={intel} maxLength={140} onChange={(e) => setIntel(e.target.value)} placeholder="Leave your mark (140 chars)"
            className="bg-black border border-white/10 p-3 rounded-[8px] text-[11px] text-white outline-none focus:border-[#FFD600]" />
          <button onClick={post} disabled={!intel.trim() || busy} className="w-full py-2 rounded-[8px] bg-[#FFD600] text-black text-[9px] font-black uppercase tracking-widest disabled:opacity-40">Sign mark</button>
        </div>
      )}
    </div>
  );
};
