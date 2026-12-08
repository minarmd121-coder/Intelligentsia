export interface Student {
  id: string;
  name: string;
  roll: string;
  studentId: string; // e.g. "25100025"
  className: string; // e.g. "NURSERY (BM-MID)", "PLAY EV", "CLASS 1"
  section: string;   // e.g. "BANGLA MEDIUM", "ENGLISH", "A", "B"
  group: string;     // e.g. "COMMON", "SCIENCE", "BUSINESS STUDIES", "HUMANITIES"
  session: string;   // e.g. "2026"
  fatherName: string;
  motherName: string;
  photoUrl?: string;
  gender?: string;
  phone?: string;
  address?: string;
  createdAt: string;
}

export interface SubjectConfig {
  id: string;
  name: string;
  totalMarks: number;    // e.g. 100 or 50 or 75
  hasWritten?: boolean;  // default true; false for CCA/SBA practical-only subjects
  hasOral: boolean;      // true for Bangla, English, etc; false for CCA, SBA
  writtenWeight: number; // default 80% (or 100% when no CT)
  hasCt: boolean;        // whether CT is included
  ctWeight: number;      // default 20% (or 0% when no CT)
  highestMark?: number;  // can be set manually or computed from all students
  passPercentage?: number; // default 33%
}

export type ClassSubjectsMap = Record<string, SubjectConfig[]>;

export interface SubjectMarkEntry {
  written?: number | null;
  oral?: number | null;
  ct: number | null;
  cq?: number | null;
  mcq?: number | null;
  pracOral?: number | null;
}

export interface ComputedSubjectMark {
  subjectId: string;
  subjectName: string;
  totalMarks: number;
  hasWritten: boolean;
  hasOral: boolean;
  hasCt: boolean;
  written: number | null;
  oral: number | null;
  cq: number | null;
  mcq: number | null;
  pracOral: number | null;
  totalRaw: number;
  totalWeighted: number; // e.g. (totalRaw) * 80%
  ct: number | null;
  totalObtained: number; // totalWeighted + ct
  obtainedPercentage: number;
  highestMark: number;
  letterGrade: string;
  gradePoint: number;
  isPassed: boolean;
}

export interface ExamResult {
  id: string;
  studentId: string;
  term: string; // e.g. "1st Term Examination - 2026", "2nd Term Examination - 2026"
  marks: {
    [subjectId: string]: SubjectMarkEntry;
  };
  attendance: {
    schoolDays: number;
    present: number;
    absent: number;
    behaviour: string;
  };
  comments: string;
  sectionMerit?: string;
  classMerit?: string;
  isCompleted?: boolean;
  updatedAt: string;
}

export interface ComputedExamResult {
  result: ExamResult;
  student: Student;
  computedSubjects: ComputedSubjectMark[];
  totalMarksPossible: number;
  totalWritten: number;
  totalOral: number;
  totalRaw: number;
  totalWeighted: number;
  totalCt: number;
  totalObtained: number;
  obtainedPercentage: number;
  cgpa: number;
  letterGrade: string;
  failedCount: number;
  isPassed: boolean;
  sectionMerit: string;
  classMerit: string;
}

export interface SchoolSettings {
  schoolName: string;
  shortName: string;
  tagline: string;
  address: string;
  logoUrl: string;
  currentTerm: string;
  currentSession: string;
  resultPublishDate: string;
  resultPrintDate: string;
  softwareCredit: string;
  calculationRules: {
    writtenOralWeight: number; // default 80%
    ctWeight: number;          // default 20%
    enableCt: boolean;         // default true
    enableOral: boolean;       // default true
    roundDecimals: number;     // default 2
    passPercentage: number;    // default 33%
  };
  signatories: {
    classTeacher: string;
    coordinator: string;
    vicePrincipal?: string;
    principal: string;
    principalName?: string;
  };
  auth: {
    adminPassword: string;
    teacherPassword: string;
  };
  adminEmail?: string;
  operators?: Array<{
    id: string;
    name: string;
    username: string;
    password: string;
  }>;
}

export interface GradingScale {
  min: number;
  max: number;
  grade: string;
  gpa: number;
}
