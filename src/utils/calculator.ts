import {
  GradingScale,
  SubjectConfig,
  SubjectMarkEntry,
  ComputedSubjectMark,
  Student,
  ExamResult,
  ComputedExamResult,
  SchoolSettings,
  ClassSubjectsMap,
} from '../types';
import { getSubjectsForClass, isClassNineOrTen } from './classSubjects';

export const DEFAULT_GRADING_SCALE: GradingScale[] = [
  { min: 80, max: 100, grade: 'A+', gpa: 5.00 },
  { min: 70, max: 79.99, grade: 'A', gpa: 4.00 },
  { min: 60, max: 69.99, grade: 'A-', gpa: 3.50 },
  { min: 50, max: 59.99, grade: 'B', gpa: 3.00 },
  { min: 40, max: 49.99, grade: 'C', gpa: 2.00 },
  { min: 33, max: 39.99, grade: 'D', gpa: 1.00 },
  { min: 0, max: 32.99, grade: 'F', gpa: 0.00 },
];

/**
 * User's Custom Rounding Rule:
 * .1 to .5 (frac <= 0.50) -> rounds down (e.g. 40.1 to 40.5 -> 40)
 * .6 to .9 (frac > 0.50)  -> rounds up   (e.g. 40.6 to 40.9 -> 41)
 * Eliminates decimal points from all marks.
 */
export function roundCustom(val: number): number {
  if (val === null || val === undefined || isNaN(val)) return 0;
  const floor = Math.floor(val);
  const frac = Number((val - floor).toFixed(4));
  if (frac <= 0.50) {
    return floor;
  } else {
    return floor + 1;
  }
}

export function getGradeAndPoint(percentage: number): { grade: string; gpa: number } {
  const rounded = roundCustom(percentage);
  for (const scale of DEFAULT_GRADING_SCALE) {
    if (rounded >= scale.min && rounded <= scale.max) {
      return { grade: scale.grade, gpa: scale.gpa };
    }
  }
  if (rounded >= 100) return { grade: 'A+', gpa: 5.00 };
  return { grade: 'F', gpa: 0.00 };
}

export function getLetterGradeFromCgpa(cgpa: number, hasFailed: boolean): string {
  if (hasFailed) return 'F';
  if (cgpa >= 5.0) return 'A+';
  if (cgpa >= 4.0) return 'A';
  if (cgpa >= 3.5) return 'A-';
  if (cgpa >= 3.0) return 'B';
  if (cgpa >= 2.0) return 'C';
  if (cgpa >= 1.0) return 'D';
  return 'F';
}

/**
 * Dynamic remarks based on student's overall Letter Grade:
 * A+ -> Weldone! Keep it up!
 * A  -> Try to do more better!
 * A- -> Pay more attention of your studies.
 * B, C, D, F -> Needs to improvement.
 */
export function getGradeComment(grade: string): string {
  const normalized = (grade || '').trim().toUpperCase();
  if (normalized === 'A+') {
    return 'Weldone! Keep it up!';
  }
  if (normalized === 'A') {
    return 'Try to do more better!';
  }
  if (normalized === 'A-') {
    return 'Pay more attention of your studies.';
  }
  // B, C, D and any other (including F)
  return 'Needs to improvement.';
}

/**
 * Computes individual subject marks with dynamic weight formula.
 * Defaults match ISC:
 * Written + Oral -> scaled to writtenWeight% (e.g. 80%) + CT (e.g. 20%) -> Total Obtained Marks
 * When CT is disabled or weight is 100%: Total Obtained = Written + Oral directly.
 */
export function computeSubjectMark(
  subject: SubjectConfig,
  markEntry: SubjectMarkEntry | undefined,
  settings: SchoolSettings,
  highestInClass: number = 0,
  className?: string
): ComputedSubjectMark {
  const isNineOrTen = isClassNineOrTen(className);
  const cq = markEntry?.cq !== undefined && markEntry?.cq !== null ? Number(markEntry.cq) : null;
  const mcq = markEntry?.mcq !== undefined && markEntry?.mcq !== null ? Number(markEntry.mcq) : null;
  const pracOral = markEntry?.pracOral !== undefined && markEntry?.pracOral !== null ? Number(markEntry.pracOral) : null;

  const hasWritten = subject.hasWritten !== false;
  const written = hasWritten && markEntry?.written !== undefined ? markEntry.written : null;
  const oral = subject.hasOral && markEntry?.oral !== undefined ? markEntry.oral : null;
  const ct = (subject.hasCt && settings.calculationRules.enableCt && markEntry?.ct !== undefined)
     ? markEntry.ct
     : null;

  const cqVal = cq !== null ? cq : (written !== null ? Number(written) : 0);
  const mcqVal = mcq !== null ? mcq : 0;
  const pracOralVal = pracOral !== null ? pracOral : (oral !== null ? Number(oral) : 0);
  const totalRaw = cqVal + mcqVal + pracOralVal;

  const fullMarks = subject.totalMarks !== undefined ? subject.totalMarks : 100;

  const writtenWeight = settings.calculationRules.enableCt
     ? (subject.writtenWeight || settings.calculationRules.writtenOralWeight || 80)
    : 100;

  const rawWeighted = (totalRaw * writtenWeight) / 100;
  const totalWeighted = roundCustom(rawWeighted);
  const ctVal = (subject.hasCt && settings.calculationRules.enableCt && ct !== null)
    ? roundCustom(Number(ct))
    : 0;

  const totalObtained = Math.min(fullMarks, roundCustom(totalWeighted + ctVal));

  const rawPercentage = fullMarks > 0
     ? (totalObtained / fullMarks) * 100
     : 0;

  const obtainedPercentage = roundCustom(rawPercentage);
  let { grade, gpa } = getGradeAndPoint(rawPercentage);
  let isMainPassed = true;
  if (fullMarks === 50) {
    if (totalWeighted <= 17) {
      isMainPassed = false;
    }
  } else {
    const minMainPass = Math.ceil(fullMarks * 0.33 * (writtenWeight / 100));
    if (totalWeighted < minMainPass) {
      isMainPassed = false;
    }
  }

  let isPassed = rawPercentage >= (subject.passPercentage || settings.calculationRules.passPercentage || 33) && isMainPassed;

  if (isNineOrTen) {
    let fullCq = 70;
    let fullMcq = 30;
    let fullPrac = 0;

    const nameLower = (subject.name || '').toLowerCase();
    const hasPrac = subject.hasOral || pracOral !== null || nameLower.includes('physics') || nameLower.includes('chemistry') || nameLower.includes('biology') || nameLower.includes('science') || nameLower.includes('agriculture') || nameLower.includes('geography');

    if (fullMarks === 100) {
      if (hasPrac) {
        fullCq = 50;
        fullMcq = 25;
        fullPrac = 25;
      } else {
        fullCq = 70;
        fullMcq = 30;
        fullPrac = 0;
      }
    } else if (fullMarks === 50) {
      if (hasPrac) {
        fullCq = 35;
        fullMcq = 0;
        fullPrac = 15;
      } else {
        fullCq = 35;
        fullMcq = 15;
        fullPrac = 0;
      }
    } else {
      if (hasPrac) {
        fullCq = fullMarks * 0.50;
        fullMcq = fullMarks * 0.25;
        fullPrac = fullMarks * 0.25;
      } else {
        fullCq = fullMarks * 0.70;
        fullMcq = fullMarks * 0.30;
        fullPrac = 0;
      }
    }

    const passForCq = Math.ceil(fullCq * 0.33);
    const passForMcq = fullMcq > 0 ? Math.ceil(fullMcq * 0.33) : 0;
    const passForPrac = fullPrac > 0 ? Math.ceil(fullPrac * 0.33) : 0;

    if (cq !== null && cq < passForCq) {
      isPassed = false;
    }
    if (fullMcq > 0 && mcq !== null && mcq < passForMcq) {
      isPassed = false;
    }
    if (fullPrac > 0 && pracOral !== null && pracOral < passForPrac) {
      isPassed = false;
    }
  }

  if (!isPassed) {
    grade = 'F';
    gpa = 0.00;
  }

  const finalHighest = Math.min(
    fullMarks,
    highestInClass > 0
      ? Math.max(highestInClass, totalObtained)
      : Math.max(subject.highestMark || 0, totalObtained)
  );

  return {
    subjectId: subject.id,
    subjectName: subject.name,
    totalMarks: fullMarks,
    hasWritten,
    hasOral: subject.hasOral && settings.calculationRules.enableOral,
    hasCt: subject.hasCt && settings.calculationRules.enableCt,
    written: written !== null ? roundCustom(written) : null,
    oral: oral !== null ? roundCustom(oral) : null,
    cq: cq !== null ? roundCustom(cq) : null,
    mcq: mcq !== null ? roundCustom(mcq) : null,
    pracOral: pracOral !== null ? roundCustom(pracOral) : null,
    totalRaw: roundCustom(totalRaw),
    totalWeighted,
    ct: ct !== null ? roundCustom(ct) : null,
    totalObtained,
    obtainedPercentage,
    highestMark: roundCustom(finalHighest),
    letterGrade: grade,
    gradePoint: gpa,
    isPassed,
  };
}

/**
 * Computes full exam result for a student
 */
export function computeFullExamResult(
  student: Student,
  result: ExamResult,
  subjects: SubjectConfig[],
  settings: SchoolSettings,
  highestMarksMap: Record<string, number> = {},
  meritList: { studentId: string; totalObtained: number; cgpa: number }[] = []
): ComputedExamResult {
  const isNineOrTen = isClassNineOrTen(student?.className);
  const safeMarks = result?.marks || {};
  const computedSubjects = (subjects || []).map((subject) => {
    const entry = safeMarks[subject.id];
    const nameKey = (subject.name || '').toLowerCase().trim();
    const highest = highestMarksMap[subject.id] || (nameKey ? highestMarksMap[nameKey] : undefined) || subject.highestMark || 0;
    return computeSubjectMark(subject, entry, settings, highest, student?.className);
  });

  const totalMarksPossible = subjects.reduce((sum, s) => sum + s.totalMarks, 0);
  const totalWritten = roundCustom(computedSubjects.reduce((sum, s) => sum + (s.written !== null ? Number(s.written) : 0), 0));
  const totalOral = roundCustom(computedSubjects.reduce((sum, s) => sum + (s.oral !== null ? Number(s.oral) : 0), 0));
  const totalRaw = roundCustom(computedSubjects.reduce((sum, s) => sum + s.totalRaw, 0));
  const totalWeighted = roundCustom(computedSubjects.reduce((sum, s) => sum + s.totalWeighted, 0));
  const totalCt = roundCustom(computedSubjects.reduce((sum, s) => sum + (s.ct !== null ? Number(s.ct) : 0), 0));
  const totalObtained = roundCustom(computedSubjects.reduce((sum, s) => sum + s.totalObtained, 0));
  
  const failedCount = computedSubjects.filter((s) => !s.isPassed || s.letterGrade === 'F').length;
  const isPassed = failedCount === 0;
  
  // CGPA calculation: Average of Grade Points across all subjects
  const totalGpa = computedSubjects.reduce((sum, s) => sum + s.gradePoint, 0);
  const cgpaRaw = computedSubjects.length > 0 ? totalGpa / computedSubjects.length : 0;
  const cgpa = isPassed ? Number(cgpaRaw.toFixed(2)) : 0.00;
  
  const letterGrade = getLetterGradeFromCgpa(cgpa, !isPassed);
  
  const obtainedPercentage = totalMarksPossible > 0
     ? Math.round((totalObtained / totalMarksPossible) * 100)
     : 0;
     
  // Merit calculations
  let classMerit = result.classMerit || '-';
  let sectionMerit = result.sectionMerit || '-';
  
  if (meritList.length > 0) {
    const sorted = [...meritList].sort((a, b) => {
      if (b.cgpa !== a.cgpa) return b.cgpa - a.cgpa;
      return b.totalObtained - a.totalObtained;
    });
    
    const rank = sorted.findIndex((item) => item.studentId === student.id);
    if (rank !== -1 && isPassed) {
      classMerit = String(rank + 1);
      sectionMerit = String(rank + 1);
    }
  }

  return {
    result,
    student,
    computedSubjects,
    totalMarksPossible,
    totalWritten,
    totalOral,
    totalRaw,
    totalWeighted,
    totalCt,
    totalObtained,
    obtainedPercentage,
    cgpa,
    letterGrade,
    failedCount,
    isPassed,
    sectionMerit,
    classMerit,
  };
}

export function computeHighestMarksMap(
  students: Student[],
  results: ExamResult[],
  subjects: SubjectConfig[],
  classSubjects: ClassSubjectsMap,
  settings: SchoolSettings,
  term?: string
): Record<string, number> {
  const map: Record<string, number> = {};
  results
    .filter((res) => !term || res.term === term)
    .forEach((res) => {
      const st = students.find((s) => s.id === res.studentId);
      if (!st) return;
      const studentSubs = getSubjectsForClass(st.className, subjects, classSubjects, st.group);
      const comp = computeFullExamResult(st, res, studentSubs, settings, {});
      comp.computedSubjects.forEach((cs) => {
        if (cs.totalObtained > 0) {
          const val = cs.totalObtained;
          if (!map[cs.subjectId] || val > map[cs.subjectId]) {
            map[cs.subjectId] = val;
          }
          const nameKey = (cs.subjectName || '').toLowerCase().trim();
          if (nameKey && (!map[nameKey] || val > map[nameKey])) {
            map[nameKey] = val;
          }
        }
      });
    });
  return map;
}
