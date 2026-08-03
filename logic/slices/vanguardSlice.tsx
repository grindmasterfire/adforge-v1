import { useCallback } from 'react';
import { collection, query, where, getDocs, writeBatch, doc, getDoc, setDoc } from '@firebase/firestore';
import { db } from '../firebase';
import { getRoleWeight } from '../physics';

/**
 * VANGUARD_ALGEBRA_SLICE_V1.3
 * The Meritocratic Audit Engine.
 * Protocol: 24h Stake Census & Role Distribution.
 */

// Canon protection list: King and Council are display-only UI labels, never stored in Firestore as roles. Only Founder, Sergeant, Admin, and Mod are stored role values that must be protected from Vanguard census override.
const OFFICER_RANKS = ['Founder', 'Sergeant', 'Admin', 'Mod'];

export const useVanguard = () => {
  /**
   * Panel 4.I: The Math
   * Alliance Stakes: 1.0 ratio | Public Stakes: 0.5 ratio.
   */
  const calculateDailyStake = (allianceTickets: number, publicTickets: number): number => {
    return (allianceTickets * 1.0) + (publicTickets * 0.5);
  };

  /**
   * executeVanguardCensus: The 24h Audit Protocol
   * Sorting the 450-soul roster to identify the Alpha 20%.
   * Enforces the Power Shield: No Production Power is utilized in this logic.
   */
  const executeVanguardCensus = useCallback(async (clanId: string) => {
    if (!clanId) return;

    // A. UTC+0 MIDNIGHT RESET PROTOCOL (THE CO-OP STANDARD)
    const configRef = doc(db, "config", "vanguard");
    const configSnap = await getDoc(configRef);
    const todayStr = new Date().toISOString().split('T')[0]; // Current UTC date: "YYYY-MM-DD" e.g. "2026-06-04"
    
    let needsReset = false;
    if (!configSnap.exists()) {
      needsReset = true;
    } else {
      const lastReset = configSnap.data().lastResetDate;
      if (todayStr > lastReset) {
        needsReset = true;
      }
    }

    if (needsReset) {
      console.log(`[ UTC_MIDNIGHT_CHECK: NEW_DAY_DETECTED | INITIATING PURGE WITH TODAY = ${todayStr} ]`);
      
      const usersRef = collection(db, "users");
      const allUsersSnap = await getDocs(usersRef);
      if (!allUsersSnap.empty) {
        let batch = writeBatch(db);
        let count = 0;

        for (const docSnap of allUsersSnap.docs) {
          const uRef = doc(db, "users", docSnap.id);
          const member = docSnap.data();
          const updateData: any = {
            alliance_tickets: 0,
            public_tickets: 0,
            isKnight: false,
            isBannerman: false,
            vanguard_weight: 0,
            vanguard_rank: null,
            last_census_points: 0,
            census_timestamp: Date.now()
          };

          if (member.role === 'Knight' || member.role === 'Bannerman') {
            updateData.role = 'Acolyte';
          }

          batch.update(uRef, updateData);
          count++;

          if (count === 500) {
            await batch.commit();
            batch = writeBatch(db);
            count = 0;
          }
        }

        if (count > 0) {
          await batch.commit();
        }
      }

      await setDoc(configRef, { lastResetDate: todayStr }, { merge: true });
      console.log(`[ PURGE_COMPLETE: STAKES_ZEROED | ROLES_REVERTED | lastResetDate UPDATED TO ${todayStr} ]`);
    }

    // B. PROCEED TO REGULAR CENSUS RUN FOR THIS CLAN
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("clan_id", "==", clanId));
    const snap = await getDocs(q);
    
    if (snap.empty) return;

    // 1. DATA EXTRACTION (POWER SHIELD ENFORCED)
    const roster = snap.docs.map(d => {
      const data = d.data();
      return {
        uid: d.id,
        role: data.role as string,
        stakePoints: calculateDailyStake(data.alliance_tickets || 0, data.public_tickets || 0)
      };
    });

    // 2. VOLATILITY LAW: SORT BY ACTION (Descending Stakes)
    roster.sort((a, b) => b.stakePoints - a.stakePoints);

    const totalPop = roster.length;
    const knightQuota = Math.ceil(totalPop * 0.05); // Top 5%
    const bannermanQuota = Math.ceil(totalPop * 0.15); // Next 15%
    
    const batch = writeBatch(db);

    roster.forEach((member, idx) => {
      const userRef = doc(db, "users", member.uid);
      let newRole = member.role;
      let weight = 0;
      let isK = false;
      let isB = false;

      // 3. ASSIGN VANGUARD STATUS (WEIGHT SOLDER)
      if (idx < knightQuota && member.stakePoints > 0) {
        isK = true;
        weight = getRoleWeight('Knight');
        if (!OFFICER_RANKS.includes(member.role)) newRole = 'Knight';
      } 
      else if (idx < (knightQuota + bannermanQuota) && member.stakePoints > 0) {
        isB = true;
        weight = getRoleWeight('Bannerman');
        if (!OFFICER_RANKS.includes(member.role)) newRole = 'Bannerman';
      }
      else {
        // 4. THE VOLATILITY LAW: REVERT IF STAKE STOPS
        if (member.role === 'Knight' || member.role === 'Bannerman') {
          newRole = 'Acolyte';
        }
      }

      // 5. ATOMIC SOLDER
      batch.update(userRef, {
        role: newRole,
        isKnight: isK,
        isBannerman: isB,
        vanguard_weight: weight,
        vanguard_rank: isK ? 'KNIGHT' : (isB ? 'BANNERMAN' : null),
        last_census_points: member.stakePoints,
        census_timestamp: Date.now()
      });
    });

    await batch.commit();
    console.log(`[ CENSUS_COMPLETE: CLAN_${clanId} | VANGUARD_RECALIBRATED ]`);
  }, []);

  return { executeVanguardCensus, calculateDailyStake };
};
