import { CrewData, CrewSignal, RaffleData } from '../../types';

export interface RegistryCrew extends CrewData {
  multiplier: number;
  clan_name?: string;
  clan_id: string | null;
  manifesto: string;
  emblem?: string;
}

export interface CrewRaffle extends RaffleData {
  crew_id: string;
  isRoyalty: boolean;
  isCompleted?: boolean;
}

