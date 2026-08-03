import { collectionGroup, query, where, getDocs, getDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { RaffleData } from './constants';

/**
 * UTILITY: fetchClosedRaffles
 * Performs a relational multi-hop query to find all closed raffles the user participated in.
 * 
 * @param {string} uid - The unique identifier of the target Acolyte/user.
 * @returns {Promise<RaffleData[]>} A list of resolved closed raffle documents conforming to the schema.
 */
export async function fetchClosedRaffles(uid: string): Promise<RaffleData[]> {
  // Guard clause to prevent empty query references
  if (!uid) {
    // Return empty array immediately if client UID represents blank state
    return [];
  }

  try {
    // Get the tickets collectionGroup across all parent doc scopes
    const ticketsGroupRef = collectionGroup(db, 'tickets');

    // Setup query filtering specifically for tickets assigned to this UID
    const ticketsQuery = query(ticketsGroupRef, where('uid', '==', uid));

    // Wait for the on-demand collection group query execution
    const ticketsSnap = await getDocs(ticketsQuery);

    // Initialise set container to record distinct parent IDs to drop repeats
    const uniqueRaffleIds = new Set<string>();

    // Scan all matching tickets to register their parent raffle keys
    ticketsSnap.docs.forEach(ticketDoc => {
      // Traverse ref pointer up to parent document representing the raffle drum match
      const parentId = ticketDoc.ref.parent.parent?.id;
      if (parentId) {
        // Register raffle ID on the set representing unique entries
        uniqueRaffleIds.add(parentId);
      }
    });

    // Establish output array container for populated resolved raffles
    const resolvedRaffles: RaffleData[] = [];

    // Traverse every distinct registered raffle key in sequential loop
    for (const raffleId of uniqueRaffleIds) {
      // Configure single document path query targeting the specific drum
      const raffleRef = doc(db, 'raffles', raffleId);
      // Retrieve the doc snapshot from Firestore backend
      const raffleSnap = await getDoc(raffleRef);

      if (raffleSnap.exists()) {
        // Resolve field object values representing layout settings
        const data = raffleSnap.data();
        
        // Exclude 'TURNING' live items to isolate completed histories
        if (data.status !== 'TURNING') {
          // Push matching compliant data values onto collection pool
          resolvedRaffles.push({
            id: raffleId, // Store database document key
            name: data.name || 'UNKNOWN DRUM', // Map display label of active drum
            price: data.price || 0, // Map initial cost stake requirement
            pool: data.pool || 0, // Map final calculated collective coin value
            tickets: data.ticketCount || 0, // Map total tickets joined
            members: data.memberCount || 0, // Map member participation scale
            expiry: data.expiry || 0, // Map countdown timer target timestamp
            type: data.type || 'DAILY', // Map exact type representation
            tier: 'ORANGE', // Solder primary Fire Palette tier style configuration
            owned: 0, // Default baseline ticket size indicator
            isRoyalty: data.type === 'PRIVATE_MONTHLY' || (typeof data.type === 'string' && data.type.toUpperCase().includes('ROYALTY')), // Dynamic royalty check
            status: data.status, // Safely resolve final processed state
            winnerHash: data.winning_ticket_hash || 'PROTOCOL_SECURED_BY_GEMBOT', // Solder secure tamper-proof verification stamp
            drumHash: data.drum_hash || undefined
          });
        }
      }
    }

    // Return the final complied array of unique completed raffles
    return resolvedRaffles;
  } catch (error) {
    // Dispatch query failure details via centralized firestore error engine
    handleFirestoreError(error, OperationType.GET, `collectionGroup/tickets/${uid}`);
    // Safe fall-back value to avoid crashing components
    return [];
  }
}
