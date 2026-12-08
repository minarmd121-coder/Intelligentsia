/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect } from 'react';
import {
  Student,
  SubjectConfig,
  ClassSubjectsMap,
  ExamResult,
  SchoolSettings,
  ComputedExamResult,
} from './types';
import {
  DEFAULT_SCHOOL_SETTINGS,
  DEFAULT_SUBJECTS,
  INITIAL_STUDENTS,
  INITIAL_RESULTS,
} from './utils/initialData';
import {
  DEFAULT_CLASS_1_SUBJECTS,
  DEFAULT_CLASS_2_SUBJECTS,
  DEFAULT_CLASS_3_SUBJECTS,
  DEFAULT_CLASS_SUBJECTS_MAP,
  getClassTemplateKey,
  getSubjectsForClass,
  normalizeClassName,
  normalizeSection,
  STANDARD_CLASSES,
  STANDARD_SECTIONS,
} from './utils/classSubjects';
import { computeFullExamResult, computeHighestMarksMap } from './utils/calculator';
import { triggerPrint, exportCardToPDF } from './utils/exportUtils';
import { LoginView } from './components/LoginModal';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { MarksEntryView } from './components/MarksEntryView';
import { ExaminationResultView } from './components/ExaminationResultView';
import { StudentsView } from './components/StudentsView';
import { BulkImportModal } from './components/BulkImportModal';
import { BatchPrintView } from './components/BatchPrintView';
import { SettingsView } from './components/SettingsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  subscribeToStudents,
  subscribeToResults,
  subscribeToSettings,
  subscribeToSubjects,
  subscribeToClassSubjects,
  saveStudentFirebase,
  deleteStudentFirebase,
  saveResultFirebase,
  saveSettingsFirebase,
  saveSubjectsFirebase,
  saveClassSubjectsFirebase,
  seedInitialDataIfNeeded
} from './utils/firebaseService';

interface UserSession {
  name: string;
  role: 'admin' | 'teacher';
  email: string;
}

const CURRENT_DATA_VERSION = '2026_12_07_v14_play_middle_bm';

export default function App() {
  // Authentication session
  const [user, setUser] = useState<UserSession | null>(() => {
    try {
      const saved = localStorage.getItem('isc_user_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Check version and refresh cache if outdated
  useEffect(() => {
    try {
      const savedVersion = localStorage.getItem('isc_data_version');
      if (savedVersion !== CURRENT_DATA_VERSION) {
        localStorage.setItem('isc_data_version', CURRENT_DATA_VERSION);
        localStorage.setItem('isc_students', JSON.stringify(INITIAL_STUDENTS));
        localStorage.setItem('isc_results', JSON.stringify(INITIAL_RESULTS));
        localStorage.setItem('isc_school_settings', JSON.stringify(DEFAULT_SCHOOL_SETTINGS));
        localStorage.removeItem('isc_class_subjects');
        setStudents(INITIAL_STUDENTS.map(normalizeStudent));
        setResults(INITIAL_RESULTS);
        setSettings(DEFAULT_SCHOOL_SETTINGS);
        setClassSubjects(DEFAULT_CLASS_SUBJECTS_MAP);
      }
    } catch (e) {
      console.warn('Cache refresh error:', e);
    }
  }, []);

  // School Settings
  const [settings, setSettings] = useState<SchoolSettings>(() => {
    try {
      const saved = localStorage.getItem('isc_school_settings');
      return saved ? JSON.parse(saved) : DEFAULT_SCHOOL_SETTINGS;
    } catch {
      return DEFAULT_SCHOOL_SETTINGS;
    }
  });

  // Subject Configurations (Pre-Primary default list)
  const [subjects, setSubjects] = useState<SubjectConfig[]>(() => {
    try {
      const saved = localStorage.getItem('isc_subjects');
      return saved ? JSON.parse(saved) : DEFAULT_SUBJECTS;
    } catch {
      return DEFAULT_SUBJECTS;
    }
  });

  // Per-class Subject Configurations (e.g., CLASS_1, CLASS_2, ...)
  const [classSubjects, setClassSubjects] = useState<ClassSubjectsMap>(() => {
    try {
      const saved = localStorage.getItem('isc_class_subjects');
      const parsed = saved ? JSON.parse(saved) : DEFAULT_CLASS_SUBJECTS_MAP;
      const merged: ClassSubjectsMap = { ...DEFAULT_CLASS_SUBJECTS_MAP, ...parsed };
      if (merged.CLASS_1 && !merged.CLASS_1.some((s: SubjectConfig) => s.id === 'c1-sba' || s.name === 'SBA')) {
        const sba = DEFAULT_CLASS_1_SUBJECTS.find((s: SubjectConfig) => s.id === 'c1-sba');
        if (sba) merged.CLASS_1 = [...merged.CLASS_1, sba];
      }
      if (merged.CLASS_2 && !merged.CLASS_2.some((s: SubjectConfig) => s.id === 'c2-sba' || s.name === 'SBA')) {
        const sba2 = DEFAULT_CLASS_2_SUBJECTS.find((s: SubjectConfig) => s.id === 'c2-sba');
        if (sba2) merged.CLASS_2 = [...merged.CLASS_2, sba2];
      }
      if (merged.CLASS_3 && !merged.CLASS_3.some((s: SubjectConfig) => s.id === 'c3-sba' || s.name === 'SBA')) {
        const sba3 = DEFAULT_CLASS_3_SUBJECTS.find((s: SubjectConfig) => s.id === 'c3-sba');
        if (sba3) merged.CLASS_3 = [...merged.CLASS_3, sba3];
      }
      if (merged.CLASS_5) {
        merged.CLASS_5 = merged.CLASS_5.filter((s: SubjectConfig) => s.id !== 'c5-cca' && s.name !== 'CCA');
      }
      return merged;
    } catch {
      return DEFAULT_CLASS_SUBJECTS_MAP;
    }
  });

  // 6-digit deterministic ID and roll generator
  const getSixDigitNumber = (seed: string): string => {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }
    const positive = Math.abs(hash);
    const num = 100000 + (positive % 900000);
    return String(num);
  };

  // Student normalizer: clean classes, strictly Bangla Medium/English Version, 6-digit rolls & IDs
  const normalizeStudent = (s: Student): Student => {
    // 1. Section / Medium normalization: strictly "Bangla Medium" or "English Version"
    const section = normalizeSection(s.section);

    // 2. Class Name clean up
    const className = normalizeClassName(s.className);

    // 3. Group normalization
    let group = 'COMMON';
    const rawCls = (s.className || '').toUpperCase().trim();
    const rawGrp = (s.group || '').toUpperCase().trim();
    if (className === 'Class Nine' || className === 'Class Ten' || rawCls.includes('NINE') || rawCls.includes('TEN') || rawCls.includes('SCIENCE') || rawGrp.includes('SCIENCE')) {
      if (rawGrp.includes('HUMANITIES') || rawGrp.includes('ART') || rawCls.includes('HUMANITIES') || rawCls.includes('ART')) {
        group = 'HUMANITIES';
      } else if (rawGrp.includes('BUSINESS') || rawGrp.includes('COMMERCE') || rawCls.includes('BUSINESS')) {
        group = 'BUSINESS STUDIES';
      } else {
        group = 'SCIENCE';
      }
    } else {
      group = 'COMMON';
    }

    // 4. 6-digit ID and roll generation
    let roll = s.roll;
    let studentId = s.studentId;
    if (!roll || !/^\d{6,8}$/.test(roll)) {
      roll = getSixDigitNumber(s.id + (s.name || ''));
    }
    if (!studentId || !/^\d{6,8}$/.test(studentId)) {
      studentId = roll;
    }

    return {
      ...s,
      className,
      roll,
      studentId,
      section,
      group,
    };
  };

  // Students Directory
  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem('isc_students');
      const list = saved ? JSON.parse(saved) : INITIAL_STUDENTS;
      return list.map(normalizeStudent);
    } catch {
      return INITIAL_STUDENTS.map(normalizeStudent);
    }
  });

  // Exam Results
  const [results, setResults] = useState<ExamResult[]>(() => {
    try {
      const saved = localStorage.getItem('isc_results');
      return saved ? JSON.parse(saved) : INITIAL_RESULTS;
    } catch {
      return INITIAL_RESULTS;
    }
  });

  // Navigation tab
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    INITIAL_STUDENTS[0]?.id || ''
  );
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isFirebaseSynced, setIsFirebaseSynced] = useState(false);

  // Initialize Firebase and subscribe to real-time updates
  useEffect(() => {
    let unsubStudents: (() => void) | undefined;
    let unsubResults: (() => void) | undefined;
    let unsubSettings: (() => void) | undefined;
    let unsubSubjects: (() => void) | undefined;
    let unsubClassSubjects: (() => void) | undefined;

    async function initFirebaseSync() {
      try {
        await seedInitialDataIfNeeded(
          INITIAL_STUDENTS,
          INITIAL_RESULTS,
          DEFAULT_SCHOOL_SETTINGS,
          DEFAULT_SUBJECTS
        );
        unsubStudents = subscribeToStudents((data) => {
          if (data && data.length > 0) {
            setStudents(data.map(normalizeStudent));
            setIsFirebaseSynced(true);
          }
        });
        unsubResults = subscribeToResults((data) => {
          if (data) {
            setResults(data);
          }
        });
        unsubSettings = subscribeToSettings((data) => {
          if (data) {
            setSettings((prev) => ({
              ...data,
              logoUrl: data.logoUrl || prev.logoUrl,
            }));
          }
        });
        unsubSubjects = subscribeToSubjects((data) => {
          if (data && data.length > 0) {
            setSubjects(data);
          }
        });
        unsubClassSubjects = subscribeToClassSubjects((data) => {
          if (data) {
            const merged: ClassSubjectsMap = { ...DEFAULT_CLASS_SUBJECTS_MAP, ...data };
            if (merged.CLASS_1 && !merged.CLASS_1.some((s: SubjectConfig) => s.id === 'c1-sba' || s.name === 'SBA')) {
              const sba = DEFAULT_CLASS_1_SUBJECTS.find((s: SubjectConfig) => s.id === 'c1-sba');
              if (sba) merged.CLASS_1 = [...merged.CLASS_1, sba];
            }
            if (merged.CLASS_2 && !merged.CLASS_2.some((s: SubjectConfig) => s.id === 'c2-sba' || s.name === 'SBA')) {
              const sba2 = DEFAULT_CLASS_2_SUBJECTS.find((s: SubjectConfig) => s.id === 'c2-sba');
              if (sba2) merged.CLASS_2 = [...merged.CLASS_2, sba2];
            }
            if (merged.CLASS_3 && !merged.CLASS_3.some((s: SubjectConfig) => s.id === 'c3-sba' || s.name === 'SBA')) {
              const sba3 = DEFAULT_CLASS_3_SUBJECTS.find((s: SubjectConfig) => s.id === 'c3-sba');
              if (sba3) merged.CLASS_3 = [...merged.CLASS_3, sba3];
            }
            if (merged.CLASS_5) {
              merged.CLASS_5 = merged.CLASS_5.filter((s: SubjectConfig) => s.id !== 'c5-cca' && s.name !== 'CCA');
            }
            setClassSubjects(merged);
          }
        });
      } catch (err) {
        console.error('Firebase realtime sync initialization error:', err);
      }
    }
    initFirebaseSync();
    return () => {
      if (unsubStudents) unsubStudents();
      if (unsubResults) unsubResults();
      if (unsubSettings) unsubSettings();
      if (unsubSubjects) unsubSubjects();
      if (unsubClassSubjects) unsubClassSubjects();
    };
  }, []);

  // Sync to localStorage as backup/offline cache
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('isc_user_session', JSON.stringify(user));
      } else {
        localStorage.removeItem('isc_user_session');
      }
    } catch (e) {
      console.error(e);
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem('isc_school_settings', JSON.stringify(settings));
    } catch (e) {
      console.error(e);
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem('isc_subjects', JSON.stringify(subjects));
    } catch (e) {
      console.error(e);
    }
  }, [subjects]);

  useEffect(() => {
    try {
      localStorage.setItem('isc_class_subjects', JSON.stringify(classSubjects));
    } catch (e) {
      console.error(e);
    }
  }, [classSubjects]);

  useEffect(() => {
    try {
      localStorage.setItem('isc_students', JSON.stringify(students));
    } catch (e) {
      console.error(e);
    }
  }, [students]);

  useEffect(() => {
    try {
      localStorage.setItem('isc_results', JSON.stringify(results));
    } catch (e) {
      console.error(e);
    }
  }, [results]);

  // Handlers with Firebase Sync
  const handleLogin = (newUser: UserSession) => {
    setUser(newUser);
  };

  const handleLogout = () => {
    setUser(null);
  };

  const handleSaveResult = async (newResult: ExamResult) => {
    setResults((prev) => {
      const idx = prev.findIndex(
        (r) => r.studentId === newResult.studentId && r.term === newResult.term
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = newResult;
        return copy;
      }
      return [...prev, newResult];
    });
    try {
      await saveResultFirebase(newResult);
    } catch (err) {
      console.error('Failed to sync result to Firebase:', err);
    }
  };

  const handleAddStudent = async (newStudent: Student) => {
    setStudents((prev) => [newStudent, ...prev]);
    try {
      await saveStudentFirebase(newStudent);
    } catch (err) {
      console.error('Failed to sync new student to Firebase:', err);
    }
  };

  const handleUpdateStudent = async (updatedStudent: Student) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === updatedStudent.id ? updatedStudent : s))
    );
    try {
      await saveStudentFirebase(updatedStudent);
    } catch (err) {
      console.error('Failed to sync updated student to Firebase:', err);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== id));
    setResults((prev) => prev.filter((r) => r.studentId !== id));
    try {
      await deleteStudentFirebase(id);
    } catch (err) {
      console.error('Failed to delete student from Firebase:', err);
    }
  };

  const handleBulkImport = async (importedStudents: Student[]) => {
    setStudents((prev) => [...importedStudents, ...prev]);
    try {
      for (const s of importedStudents) {
        await saveStudentFirebase(s);
      }
    } catch (err) {
      console.error('Failed to sync bulk students to Firebase:', err);
    }
  };

  const handleUpdateSettings = async (newSettings: SchoolSettings) => {
    setSettings(newSettings);
    try {
      await saveSettingsFirebase(newSettings);
    } catch (err) {
      console.error('Failed to sync settings to Firebase:', err);
    }
  };

  const handleUpdateSubjects = async (newSubjects: SubjectConfig[]) => {
    setSubjects(newSubjects);
    try {
      await saveSubjectsFirebase(newSubjects);
    } catch (err) {
      console.error('Failed to sync subjects to Firebase:', err);
    }
  };

  const handleUpdateClassSubjects = async (classKey: string, updated: SubjectConfig[]) => {
    const nextMap = { ...classSubjects, [classKey]: updated };
    setClassSubjects(nextMap);
    try {
      await saveClassSubjectsFirebase(nextMap);
    } catch (err) {
      console.error('Failed to sync class subjects to Firebase:', err);
    }
  };

  const handleRestoreAllData = async (data: {
    settings: SchoolSettings;
    subjects: SubjectConfig[];
    students: Student[];
    results: ExamResult[];
  }) => {
    setSettings(data.settings);
    setSubjects(data.subjects);
    setStudents(data.students);
    setResults(data.results);
    try {
      await saveSettingsFirebase(data.settings);
      await saveSubjectsFirebase(data.subjects);
      for (const s of data.students) {
        await saveStudentFirebase(s);
      }
      for (const r of data.results) {
        await saveResultFirebase(r);
      }
    } catch (err) {
      console.error('Failed to restore data to Firebase:', err);
    }
  };

  const handleNavigate = (tab: string, studentId?: string) => {
    if (studentId) {
      setSelectedStudentId(studentId);
    }
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Quick Action Exports for currently selected student
  const activeStudent =
    students.find((s) => s.id === selectedStudentId) || students[0];
  const activeResult = results.find(
    (r) => r.studentId === activeStudent?.id && r.term === settings.currentTerm
  ) || {
    id: `res-${activeStudent?.id}-${settings.currentTerm}`,
    studentId: activeStudent?.id || '',
    term: settings.currentTerm,
    marks: {},
    attendance: {
      schoolDays: 47,
      present: 34,
      absent: 13,
      behaviour: 'Keep it up',
    },
    comments: 'Put a little effort to attain excellent result.',
    updatedAt: new Date().toISOString(),
  };
  const activeSubjects = getSubjectsForClass(activeStudent?.className, subjects, classSubjects);
  const activeComputed: ComputedExamResult | null = activeStudent
    ? computeFullExamResult(activeStudent, activeResult, activeSubjects, settings)
    : null;

  const handleQuickPrint = () => {
    if (currentTab !== 'result-cards' && currentTab !== 'batch-print') {
      setCurrentTab('result-cards');
      setTimeout(() => triggerPrint(), 300);
    } else {
      triggerPrint();
    }
  };

  // If not logged in, show Login view
  if (!user) {
    return <LoginView settings={settings} onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <Navbar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        settings={settings}
        user={user}
        onLogout={handleLogout}
        onQuickPrint={handleQuickPrint}
      />
      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        <ErrorBoundary>
          {currentTab === 'dashboard' && (
            <DashboardView
              students={students}
              subjects={subjects}
              classSubjects={classSubjects}
              results={results}
              settings={settings}
              onNavigate={handleNavigate}
              onOpenBulkImport={() => setIsBulkModalOpen(true)}
            />
          )}
          {currentTab === 'marks-entry' && (
            <MarksEntryView
              students={students}
              subjects={subjects}
              onUpdateSubjects={handleUpdateSubjects}
              classSubjects={classSubjects}
              onUpdateClassSubjects={handleUpdateClassSubjects}
              results={results}
              onSaveResult={handleSaveResult}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onViewCard={(studentId) => handleNavigate('result-cards', studentId)}
            />
          )}
          {currentTab === 'result-cards' && (
            <ExaminationResultView
              students={students}
              subjects={subjects}
              classSubjects={classSubjects}
              results={results}
              settings={settings}
              selectedStudentId={selectedStudentId}
              onUpdateSettings={handleUpdateSettings}
              onSaveResult={handleSaveResult}
            />
          )}
          {currentTab === 'students' && (
            <StudentsView
              students={students}
              onAddStudent={handleAddStudent}
              onUpdateStudent={handleUpdateStudent}
              onDeleteStudent={handleDeleteStudent}
              results={results}
              onSaveResult={handleSaveResult}
              subjects={subjects}
              classSubjects={classSubjects}
              settings={settings}
              onViewResultCard={(studentId) => handleNavigate('result-cards', studentId)}
              onNavigateToMarksEntry={(studentId) => handleNavigate('marks-entry', studentId)}
            />
          )}
          {currentTab === 'batch-print' && (
            <BatchPrintView
              students={students}
              subjects={subjects}
              classSubjects={classSubjects}
              results={results}
              settings={settings}
            />
          )}
          {currentTab === 'bulk-import' && (
            <div className="max-w-4xl mx-auto px-4 py-8">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
                <h2 className="text-lg font-bold text-slate-800 mb-2">Import Student Data</h2>
                <p className="text-xs text-slate-500 mb-4">
                    Upload a Word (.docx) file with student info
                </p>
                <button
                  onClick={() => setIsBulkModalOpen(true)}
                  className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
                >
                  Open Bulk Import
                </button>
              </div>
            </div>
          )}
          {currentTab === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              subjects={subjects}
              students={students}
              results={results}
              onRestoreAllData={handleRestoreAllData}
            />
          )}
        </ErrorBoundary>
      </main>
      {/* Bulk Import Modal */}
      {isBulkModalOpen && (
        <BulkImportModal
          onImport={handleBulkImport}
          onClose={() => setIsBulkModalOpen(false)}
          defaultSession={settings.currentSession}
        />
      )}
      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500 no-print">
        <div className="flex items-center justify-center max-w-7xl mx-auto">
          <span>{settings.schoolName} &copy; {settings.currentSession} | ISC</span>
        </div>
      </footer>
    </div>
  );
}
