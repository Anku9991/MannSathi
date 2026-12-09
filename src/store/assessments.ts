import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AssessmentAnswers, AssessmentDomain, ScoreBand } from '@/logic/assessment';
import { secureJsonStorage } from '@/storage/secureJsonStorage';
import { registerReset } from '@/storage/wipe';

export type GenderOption = 'male' | 'female' | 'other' | 'preferNot';
export type VisitType = 'opd' | 'attendant' | 'walkIn' | 'staff';
export type PreferredDay = 'today' | 'tomorrow';
export type ConsultationSlot = 'morning' | 'afternoon' | 'evening';
export type ConsultationMode = 'inPerson' | 'teleConsult';

export interface PatientDetails {
  fullName: string;
  age: number;
  gender: GenderOption;
  phone: string;
  visitType: VisitType;
  uhid?: string;
  note?: string;
}

export interface ConsultationBooking {
  token: string;
  department: string;
  preferredDay: PreferredDay;
  slot: ConsultationSlot;
  mode: ConsultationMode;
  bookedAt: number;
}

export interface AssessmentRecord {
  id: string;
  createdAt: number;
  patient: PatientDetails;
  answers: AssessmentAnswers;
  score: number;
  band: ScoreBand;
  needsPsychiatryConsult: boolean;
  domains: Record<AssessmentDomain, number>;
  focusAreas: AssessmentDomain[];
  booking?: ConsultationBooking;
}

interface AssessmentsState {
  items: AssessmentRecord[];
  add: (record: Omit<AssessmentRecord, 'id' | 'createdAt'>) => AssessmentRecord;
  attachBooking: (id: string, booking: ConsultationBooking) => void;
  clearAll: () => void;
}

function makeId(): string {
  return `asmt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const useAssessments = create<AssessmentsState>()(
  persist(
    (set) => ({
      items: [],
      add: (input) => {
        const record: AssessmentRecord = {
          ...input,
          id: makeId(),
          createdAt: Date.now(),
        };
        set((state) => ({ items: [record, ...state.items].slice(0, 100) }));
        return record;
      },
      attachBooking: (id, booking) =>
        set((state) => ({
          items: state.items.map((item) => (item.id === id ? { ...item, booking } : item)),
        })),
      clearAll: () => set({ items: [] }),
    }),
    {
      name: 'ms.assessments',
      version: 1,
      storage: createJSONStorage(() => secureJsonStorage),
      partialize: ({ items }) => ({ items }),
    },
  ),
);

registerReset(() => {
  useAssessments.getState().clearAll();
});
