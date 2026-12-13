// Shamaspur Bhikhari pilot — asli GP data (GRAM_PANCHAYAT_DATA.md se)
export const GP = {
  nameOfficial: 'Shamaspur Bhikhari',
  nameAsCalled: 'Samaspur Bhikhari',
  gpLgdCode: 61937,
  blockName: 'Shamsabad',
  blockLgdCode: 1102,
  tehsilName: 'Kaimganj',
  districtName: 'Farrukhabad',
  districtLgdCode: 141,
  census2011VillageCode: 145936,
  households2011: 326,
  population2011: 1720,
} as const;

export const NEIGHBOUR_GP = {
  nameOfficial: 'Roshnabad',
  gpLgdCode: 61933,
  blockName: 'Shamsabad',
  districtName: 'Farrukhabad',
  households2011: 587,
  population2011: 3185,
  pinCode: '209745',
} as const;

export const CANDIDATE = {
  nameAsGivenByUser: 'GANTHE TIWARI',
  nameDisplay: 'Ganthe Tiwari',
  // naam ki sahi spelling + photo + party/nishan confirm karna baki hai
  promisesHindi: [
    'Gaon me RCC sadak banna',
    'Park banna',
    'Needy parivaro ki ladkiyon ki shaadi me Rs 10,000 ki madad',
    'Gram Panchayat me sabhi zarooratmand parivaro ki madad, sab logo ke liye suvidha',
  ],
} as const;

// Backend API ka URL yahan ayega jab server live hoga (abhi offline-first demo hai)
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? '';
