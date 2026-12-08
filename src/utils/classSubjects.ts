import { ClassSubjectsMap, SubjectConfig } from '../types';

export const STANDARD_CLASSES = [
  'Pre-Play Morning',
  'Pre-Play Middle',
  'Play Morning',
  'Play Middle',
  'Nursery Morning',
  'Nursery Middle',
  'KG Morning',
  'KG Middle',
  'Class One',
  'Class Two',
  'Class Three',
  'Class Four',
  'Class Five',
  'Class Six',
  'Class Seven',
  'Class Eight',
  'Class Nine',
  'Class Ten',
] as const;

export type StandardClassName = typeof STANDARD_CLASSES[number];

export const STANDARD_SECTIONS = [
  'Bangla Medium',
  'English Version',
] as const;

export function normalizeClassName(raw?: string): string {
  const c = (raw || '').toUpperCase().trim();
  if (!c) return 'Class One';

  // Check exact matches
  for (const std of STANDARD_CLASSES) {
    if (std.toUpperCase() === c) return std;
  }

  // Pre-Primary
  if (c.includes('PRE-PLAY') || c.includes('PRE PLAY')) {
    return c.includes('MID') ? 'Pre-Play Middle' : 'Pre-Play Morning';
  }
  if (c.includes('PLAY')) {
    return c.includes('MID') ? 'Play Middle' : 'Play Morning';
  }
  if (c.includes('NURSERY')) {
    return c.includes('MID') ? 'Nursery Middle' : 'Nursery Morning';
  }
  if (c.includes('KG') || c.includes('KINDERGARTEN')) {
    return c.includes('MID') ? 'KG Middle' : 'KG Morning';
  }

  // School Classes (Class One to Class Ten)
  if (c.includes('TEN') || /\b10\b/.test(c)) return 'Class Ten';
  if (c.includes('NINE') || /\b9\b/.test(c)) return 'Class Nine';
  if (c.includes('EIGHT') || /\b8\b/.test(c)) return 'Class Eight';
  if (c.includes('SEVEN') || /\b7\b/.test(c)) return 'Class Seven';
  if (c.includes('SIX') || /\b6\b/.test(c)) return 'Class Six';
  if (c.includes('FIVE') || /\b5\b/.test(c)) return 'Class Five';
  if (c.includes('FOUR') || /\b4\b/.test(c)) return 'Class Four';
  if (c.includes('THREE') || /\b3\b/.test(c)) return 'Class Three';
  if (c.includes('TWO') || /\b2\b/.test(c)) return 'Class Two';
  if (c.includes('ONE') || /\b1\b/.test(c)) return 'Class One';

  return 'Class One';
}

export function normalizeSection(raw?: string): string {
  const s = (raw || '').toUpperCase().trim();
  return s.includes('EV') || s.includes('ENGLISH') ? 'English Version' : 'Bangla Medium';
}

/**
 * Resolves any student's className and group into a standardized template key.
 * Pre-Primary (Pre-Play, Play, Nursery, KG) -> 'PRE_PRIMARY'
 * Classes 1 to 10 -> 'CLASS_1' ... 'CLASS_10'
 */
export function getClassTemplateKey(className?: string, group?: string): string {
  const c = (className || '').toUpperCase().trim();
  const g = (group || '').toUpperCase().trim();
  if (!c) return 'PRE_PRIMARY';

  if (
    c.includes('PRE-PLAY') ||
    c.includes('PRE PLAY') ||
    c.includes('PLAY') ||
    c.includes('NURSERY') ||
    c.includes('KG') ||
    c.includes('KINDERGARTEN') ||
    c.includes('PRE-PRIMARY')
  ) {
    return 'PRE_PRIMARY';
  }

  // Check 10 before 1 so "CLASS 10" doesn't match "1"
  if (c.includes('TEN') || /\b10\b/.test(c)) return 'CLASS_10';
  if (c.includes('NINE') || /\b9\b/.test(c)) {
    if (g.includes('HUMANITIES') || g.includes('HUM') || g.includes('ART') || c.includes('HUMANITIES') || c.includes('ART')) {
      return 'CLASS_9_HUMANITIES';
    }
    return 'CLASS_9_SCIENCE';
  }
  if (c.includes('EIGHT') || /\b8\b/.test(c)) return 'CLASS_8';
  if (c.includes('SEVEN') || /\b7\b/.test(c)) return 'CLASS_7';
  if (c.includes('SIX') || /\b6\b/.test(c)) return 'CLASS_6';
  if (c.includes('FIVE') || /\b5\b/.test(c)) return 'CLASS_5';
  if (c.includes('FOUR') || /\b4\b/.test(c)) return 'CLASS_4';
  if (c.includes('THREE') || /\b3\b/.test(c)) return 'CLASS_3';
  if (c.includes('TWO') || /\b2\b/.test(c)) return 'CLASS_2';
  if (c.includes('ONE') || /\b1\b/.test(c)) return 'CLASS_1';

  return 'PRE_PRIMARY';
}

export function getClassTemplateLabel(templateKey: string): string {
  switch (templateKey) {
    case 'PRE_PRIMARY':
      return 'Pre-Primary (Play, Nursery, KG)';
    case 'CLASS_1':
      return 'Class One';
    case 'CLASS_2':
      return 'Class Two';
    case 'CLASS_3':
      return 'Class Three';
    case 'CLASS_4':
      return 'Class Four';
    case 'CLASS_5':
      return 'Class Five';
    case 'CLASS_6':
      return 'Class Six';
    case 'CLASS_7':
      return 'Class Seven';
    case 'CLASS_8':
      return 'Class Eight';
    case 'CLASS_9_SCIENCE':
      return 'Class Nine (Science)';
    case 'CLASS_9_HUMANITIES':
      return 'Class Nine (Humanities)';
    case 'CLASS_10':
      return 'Class Ten';
    default:
      return templateKey;
  }
}

export const DEFAULT_CLASS_1_SUBJECTS: SubjectConfig[] = [
  {
    id: 'c1-bangla-1',
    name: 'Bangla 1st Paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 96,
    passPercentage: 33,
  },
  {
    id: 'c1-bangla-2',
    name: 'Bangla 2nd Paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 48,
    passPercentage: 33,
  },
  {
    id: 'c1-english-1',
    name: 'English 1st Paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c1-english-2',
    name: 'English 2nd Paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 47,
    passPercentage: 33,
  },
  {
    id: 'c1-math',
    name: 'Mathematics',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 99,
    passPercentage: 33,
  },
  {
    id: 'c1-bgs',
    name: 'Bangladesh & Global Studies',
    totalMarks: 50,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 48,
    passPercentage: 33,
  },
  {
    id: 'c1-religion',
    name: 'Religion and Moral Studies',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c1-ict',
    name: 'Information & Communication Technology',
    totalMarks: 50,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 50,
    passPercentage: 33,
  },
  {
    id: 'c1-cca',
    name: 'CCA',
    totalMarks: 100,
    hasWritten: false,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c1-sba',
    name: 'SBA',
    totalMarks: 100,
    hasWritten: false,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 100,
    passPercentage: 33,
  },
];

export const DEFAULT_CLASS_2_SUBJECTS: SubjectConfig[] = [
  {
    id: 'c2-bangla-1',
    name: 'Bangla 1st Paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 96,
    passPercentage: 33,
  },
  {
    id: 'c2-bangla-2',
    name: 'Bangla 2nd Paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 48,
    passPercentage: 33,
  },
  {
    id: 'c2-english-1',
    name: 'English 1st Paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c2-english-2',
    name: 'English 2nd Paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 47,
    passPercentage: 33,
  },
  {
    id: 'c2-math',
    name: 'Mathematics',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 99,
    passPercentage: 33,
  },
  {
    id: 'c2-bgs',
    name: 'Bangladesh & Global Studies',
    totalMarks: 50,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 48,
    passPercentage: 33,
  },
  {
    id: 'c2-religion',
    name: 'Religion and Moral Studies',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c2-ict',
    name: 'Information & Communication Technology',
    totalMarks: 50,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 50,
    passPercentage: 33,
  },
  {
    id: 'c2-cca',
    name: 'CCA',
    totalMarks: 100,
    hasWritten: false,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c2-sba',
    name: 'SBA',
    totalMarks: 100,
    hasWritten: false,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 100,
    passPercentage: 33,
  },
];

export const DEFAULT_CLASS_3_SUBJECTS: SubjectConfig[] = [
  {
    id: 'c3-bangla-1',
    name: 'Bangla 1st Paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 96,
    passPercentage: 33,
  },
  {
    id: 'c3-bangla-2',
    name: 'Bangla 2nd Paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 48,
    passPercentage: 33,
  },
  {
    id: 'c3-english-1',
    name: 'English 1st Paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c3-english-2',
    name: 'English 2nd Paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 47,
    passPercentage: 33,
  },
  {
    id: 'c3-math',
    name: 'Mathematics',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 99,
    passPercentage: 33,
  },
  {
    id: 'c3-science',
    name: 'Science',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c3-bgs',
    name: 'Bangladesh & Global Studies',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 92,
    passPercentage: 33,
  },
  {
    id: 'c3-religion',
    name: 'Religion and Moral Studies',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c3-ict',
    name: 'Information & Communication Technology',
    totalMarks: 50,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 50,
    passPercentage: 33,
  },
  {
    id: 'c3-cca',
    name: 'CCA',
    totalMarks: 100,
    hasWritten: false,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c3-sba',
    name: 'SBA',
    totalMarks: 100,
    hasWritten: false,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 100,
    passPercentage: 33,
  },
];

export const DEFAULT_CLASS_4_SUBJECTS: SubjectConfig[] = [
  {
    id: 'c4-bangla-1',
    name: 'Bangla 1st Paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 96,
    passPercentage: 33,
  },
  {
    id: 'c4-bangla-2',
    name: 'Bangla 2nd Paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 48,
    passPercentage: 33,
  },
  {
    id: 'c4-english-1',
    name: 'English 1st Paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c4-english-2',
    name: 'English 2nd Paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 47,
    passPercentage: 33,
  },
  {
    id: 'c4-math',
    name: 'Mathematics',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 99,
    passPercentage: 33,
  },
  {
    id: 'c4-science',
    name: 'Science',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c4-bgs',
    name: 'Bangladesh & Global Studies',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 92,
    passPercentage: 33,
  },
  {
    id: 'c4-religion',
    name: 'Religion and Moral Studies',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c4-ict',
    name: 'Information & Communication Technology',
    totalMarks: 50,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 50,
    passPercentage: 33,
  },
  {
    id: 'c4-cca',
    name: 'CCA',
    totalMarks: 100,
    hasWritten: false,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c4-sba',
    name: 'SBA',
    totalMarks: 100,
    hasWritten: false,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 100,
    passPercentage: 33,
  },
];

export const DEFAULT_CLASS_5_SUBJECTS: SubjectConfig[] = [
  {
    id: 'c5-bangla',
    name: 'Bangla',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 96,
    passPercentage: 33,
  },
  {
    id: 'c5-english',
    name: 'English',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c5-math',
    name: 'Mathematics',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 99,
    passPercentage: 33,
  },
  {
    id: 'c5-science',
    name: 'Science',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c5-bgs',
    name: 'Bangladesh & Global Studies',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 92,
    passPercentage: 33,
  },
  {
    id: 'c5-religion',
    name: 'Religion and Moral Studies',
    totalMarks: 100,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c5-ict',
    name: 'Information & Communication Technology',
    totalMarks: 50,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 50,
    passPercentage: 33,
  },
  {
    id: 'c5-sba',
    name: 'SBA',
    totalMarks: 100,
    hasWritten: false,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 100,
    passPercentage: 33,
  },
];

export const DEFAULT_CLASS_6_SUBJECTS: SubjectConfig[] = [
  {
    id: 'c6-bangla-1',
    name: 'Bangla 1st paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 96,
    passPercentage: 33,
  },
  {
    id: 'c6-bangla-2',
    name: 'Bangla 2nd paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 48,
    passPercentage: 33,
  },
  {
    id: 'c6-english-1',
    name: 'English 1st paper',
    totalMarks: 100,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c6-english-2',
    name: 'English 2nd paper',
    totalMarks: 50,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 47,
    passPercentage: 33,
  },
  {
    id: 'c6-math',
    name: 'Mathematics',
    totalMarks: 100,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 99,
    passPercentage: 33,
  },
  {
    id: 'c6-science',
    name: 'Science',
    totalMarks: 100,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c6-bgs',
    name: 'Bangladesh & Global Studies',
    totalMarks: 100,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 92,
    passPercentage: 33,
  },
  {
    id: 'c6-religion',
    name: 'Religion',
    totalMarks: 100,
    hasWritten: true,
    hasOral: false,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 98,
    passPercentage: 33,
  },
  {
    id: 'c6-ict',
    name: 'ICT',
    totalMarks: 50,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 50,
    passPercentage: 33,
  },
  {
    id: 'c6-agriculture',
    name: 'Agriculture',
    totalMarks: 50,
    hasWritten: true,
    hasOral: true,
    writtenWeight: 80,
    hasCt: true,
    ctWeight: 20,
    highestMark: 46,
    passPercentage: 33,
  },
];

export const DEFAULT_CLASS_7_SUBJECTS: SubjectConfig[] = DEFAULT_CLASS_6_SUBJECTS.map((s) => ({
  ...s,
  id: s.id.replace('c6-', 'c7-'),
}));

export const DEFAULT_CLASS_8_SUBJECTS: SubjectConfig[] = DEFAULT_CLASS_6_SUBJECTS.map((s) => ({
  ...s,
  id: s.id.replace('c6-', 'c8-'),
}));

/**
 * Class Nine Science Subjects (based on Class Nine Science sample sheet):
 * 1. Bangla 1st paper (100)
 * 2. Bangla 2nd paper (100)
 * 3. English 1st paper (100)
 * 4. English 2nd paper (100)
 * 5. General Math (100)
 * 6. Bangladesh & Global Studies (100)
 * 7. Religion and Moral Studies (100)
 * 8. Physics (100)
 * 9. Information & Communication Technology (50)
 * 10. Chemistry (100)
 * 11. Biology (100)
 * 12. Agriculture (Optional 100)
 */
export const DEFAULT_CLASS_9_SCIENCE_SUBJECTS: SubjectConfig[] = [
  { id: 'c9s-bangla-1', name: 'Bangla 1st paper', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 96, passPercentage: 33 },
  { id: 'c9s-bangla-2', name: 'Bangla 2nd paper', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 95, passPercentage: 33 },
  { id: 'c9s-english-1', name: 'English 1st paper', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 98, passPercentage: 33 },
  { id: 'c9s-english-2', name: 'English 2nd paper', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 97, passPercentage: 33 },
  { id: 'c9s-math', name: 'General Math', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 99, passPercentage: 33 },
  { id: 'c9s-bgs', name: 'Bangladesh & Global Studies', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 92, passPercentage: 33 },
  { id: 'c9s-religion', name: 'Religion and Moral Studies', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 98, passPercentage: 33 },
  { id: 'c9s-physics', name: 'Physics', totalMarks: 100, hasWritten: true, hasOral: true, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 98, passPercentage: 33 },
  { id: 'c9s-ict', name: 'Information & Communication Technology', totalMarks: 50, hasWritten: true, hasOral: true, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 50, passPercentage: 33 },
  { id: 'c9s-chemistry', name: 'Chemistry', totalMarks: 100, hasWritten: true, hasOral: true, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 98, passPercentage: 33 },
  { id: 'c9s-biology', name: 'Biology', totalMarks: 100, hasWritten: true, hasOral: true, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 98, passPercentage: 33 },
  { id: 'c9s-agri', name: 'Agriculture (Optional)', totalMarks: 100, hasWritten: true, hasOral: true, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 100, passPercentage: 33 },
];

/**
 * Class Nine Humanities Subjects:
 */
export const DEFAULT_CLASS_9_HUMANITIES_SUBJECTS: SubjectConfig[] = [
  { id: 'c9h-bangla-1', name: 'Bangla 1st paper', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 96, passPercentage: 33 },
  { id: 'c9h-bangla-2', name: 'Bangla 2nd paper', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 95, passPercentage: 33 },
  { id: 'c9h-english-1', name: 'English 1st paper', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 98, passPercentage: 33 },
  { id: 'c9h-english-2', name: 'English 2nd paper', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 97, passPercentage: 33 },
  { id: 'c9h-math', name: 'Mathematics', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 99, passPercentage: 33 },
  { id: 'c9h-science', name: 'Science', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 96, passPercentage: 33 },
  { id: 'c9h-religion', name: 'Religion and Moral Studies', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 98, passPercentage: 33 },
  { id: 'c9h-history', name: 'History of Bangladesh and World', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 95, passPercentage: 33 },
  { id: 'c9h-ict', name: 'Information & Communication Technology', totalMarks: 50, hasWritten: true, hasOral: true, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 50, passPercentage: 33 },
  { id: 'c9h-civics', name: 'Civics and Citizenship', totalMarks: 100, hasWritten: true, hasOral: false, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 96, passPercentage: 33 },
  { id: 'c9h-geography', name: 'Geography', totalMarks: 100, hasWritten: true, hasOral: true, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 96, passPercentage: 33 },
  { id: 'c9h-agri', name: 'Agriculture (Optional)', totalMarks: 100, hasWritten: true, hasOral: true, writtenWeight: 80, hasCt: true, ctWeight: 20, highestMark: 100, passPercentage: 33 },
];

export const DEFAULT_CLASS_SUBJECTS_MAP: ClassSubjectsMap = {
  CLASS_1: DEFAULT_CLASS_1_SUBJECTS,
  CLASS_2: DEFAULT_CLASS_2_SUBJECTS,
  CLASS_3: DEFAULT_CLASS_3_SUBJECTS,
  CLASS_4: DEFAULT_CLASS_4_SUBJECTS,
  CLASS_5: DEFAULT_CLASS_5_SUBJECTS,
  CLASS_6: DEFAULT_CLASS_6_SUBJECTS,
  CLASS_7: DEFAULT_CLASS_7_SUBJECTS,
  CLASS_8: DEFAULT_CLASS_8_SUBJECTS,
  CLASS_9_SCIENCE: DEFAULT_CLASS_9_SCIENCE_SUBJECTS,
  CLASS_9_HUMANITIES: DEFAULT_CLASS_9_HUMANITIES_SUBJECTS,
  CLASS_10: DEFAULT_CLASS_9_SCIENCE_SUBJECTS,
};

/**
 * Returns the subject list for a given student's class.
 */
export function getSubjectsForClass(
  className: string | undefined,
  globalSubjects: SubjectConfig[],
  classSubjectsMap?: ClassSubjectsMap,
  group?: string
): SubjectConfig[] {
  const key = getClassTemplateKey(className, group);
  if (key === 'PRE_PRIMARY') {
    return globalSubjects;
  }
  const configured = classSubjectsMap?.[key];
  if (configured && configured.length > 0) {
    if (['CLASS_1', 'CLASS_2', 'CLASS_3', 'CLASS_4', 'CLASS_5'].includes(key)) {
      const prefix = key === 'CLASS_1' ? 'c1' : key === 'CLASS_2' ? 'c2' : key === 'CLASS_3' ? 'c3' : key === 'CLASS_4' ? 'c4' : 'c5';
      if (!configured.some((s) => s.id === `${prefix}-sba` || s.name.toUpperCase() === 'SBA')) {
        const defaultList = key === 'CLASS_1' ? DEFAULT_CLASS_1_SUBJECTS : key === 'CLASS_2' ? DEFAULT_CLASS_2_SUBJECTS : key === 'CLASS_3' ? DEFAULT_CLASS_3_SUBJECTS : key === 'CLASS_4' ? DEFAULT_CLASS_4_SUBJECTS : DEFAULT_CLASS_5_SUBJECTS;
        const sbaSub = defaultList.find((s) => s.name.toUpperCase() === 'SBA');
        if (sbaSub) {
          return [...configured, sbaSub];
        }
      }
    }
    return configured;
  }
  switch (key) {
    case 'CLASS_1': return DEFAULT_CLASS_1_SUBJECTS;
    case 'CLASS_2': return DEFAULT_CLASS_2_SUBJECTS;
    case 'CLASS_3': return DEFAULT_CLASS_3_SUBJECTS;
    case 'CLASS_4': return DEFAULT_CLASS_4_SUBJECTS;
    case 'CLASS_5': return DEFAULT_CLASS_5_SUBJECTS;
    case 'CLASS_6': return DEFAULT_CLASS_6_SUBJECTS;
    case 'CLASS_7': return DEFAULT_CLASS_7_SUBJECTS;
    case 'CLASS_8': return DEFAULT_CLASS_8_SUBJECTS;
    case 'CLASS_9_SCIENCE': return DEFAULT_CLASS_9_SCIENCE_SUBJECTS;
    case 'CLASS_9_HUMANITIES': return DEFAULT_CLASS_9_HUMANITIES_SUBJECTS;
    case 'CLASS_10': return DEFAULT_CLASS_9_SCIENCE_SUBJECTS;
    default: return globalSubjects;
  }
}

/**
 * Checks whether a class uses the dedicated Class 1-5 result card format
 */
export function isClassResultCardV2(className?: string): boolean {
  const key = getClassTemplateKey(className);
  return ['CLASS_1', 'CLASS_2', 'CLASS_3', 'CLASS_4', 'CLASS_5'].includes(key);
}

/**
 * Checks whether merit (Section Merit & Class Merit) should be hidden/crossed out
 */
export function isMeritHiddenClass(className?: string): boolean {
  const key = getClassTemplateKey(className);
  return ['CLASS_1', 'CLASS_2', 'CLASS_3', 'CLASS_4', 'CLASS_5', 'CLASS_9_SCIENCE', 'CLASS_9_HUMANITIES'].includes(key);
}

/**
 * Checks whether a class is Class Nine (Science or Humanities)
 */
export function isClassNine(className?: string): boolean {
  const c = (className || '').toUpperCase();
  return c.includes('NINE') || /\b9\b/.test(c);
}

/**
 * Checks whether a class is Class Nine or Class Ten
 */
export function isClassNineOrTen(className?: string): boolean {
  const c = (className || '').toUpperCase();
  return c.includes('NINE') || c.includes('TEN') || /\b9\b/.test(c) || /\b10\b/.test(c);
}

