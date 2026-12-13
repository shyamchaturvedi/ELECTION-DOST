export type Problem =
  | 'Sadak'
  | 'Peene ka paani'
  | 'Naali / safai'
  | 'Bijli'
  | 'Awas'
  | 'Ration'
  | 'Pension'
  | 'Naukri / rozgar'
  | 'Khet / sinchai'
  | 'Dusri';

export const PROBLEMS: Problem[] = [
  'Sadak',
  'Peene ka paani',
  'Naali / safai',
  'Bijli',
  'Awas',
  'Ration',
  'Pension',
  'Naukri / rozgar',
  'Khet / sinchai',
  'Dusri',
];

export interface SurveyEntry {
  gpLgdCode: number;
  worker: string;
  house: string; // ghar number / mohalla
  person: string; // sampark karne wale ka naam
  mobile: string; // 10 ank
  hasWhatsapp: boolean;
  consent: boolean; // sampark ke liye haan — bina iske save nahi
  problem: Problem;
  detail: string;
  meeting: 'Haan' | 'Nahi' | 'Pata nahi';
  createdAt: string; // ISO
  synced: boolean; // false = backend pe jana baki hai
}
