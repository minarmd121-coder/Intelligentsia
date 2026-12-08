import React, { useState, useEffect } from 'react';
import {
  Student,
  SubjectConfig,
  ExamResult,
  SchoolSettings,
  ComputedExamResult,
  ClassSubjectsMap,
  SubjectMarkEntry,
} from '../types';
import {
  computeFullExamResult,
  computeSubjectMark,
  getGradeComment,
} from '../utils/calculator';
import {
  getClassTemplateKey,
  getClassTemplateLabel,
  getSubjectsForClass,
  isClassResultCardV2,
  isClassNine,
  STANDARD_CLASSES,
} from '../utils/classSubjects';
import {
  Calculator,
  Save,
  Printer,
  FileDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Sliders,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Eye,
} from 'lucide-react';
import { ResultCard } from './ResultCard';
import { exportCardToPDF, triggerPrint } from '../utils/exportUtils';

interface MarksEntryViewProps {
  students: Student[];
  subjects: SubjectConfig[];
  onUpdateSubjects: (subjects: SubjectConfig[]) => void;
  classSubjects?: ClassSubjectsMap;
  onUpdateClassSubjects?: (classKey: string, subjects: SubjectConfig[]) => void;
  results: ExamResult[];
  onSaveResult: (result: ExamResult) => void;
  settings: SchoolSettings;
  onUpdateSettings: (settings: SchoolSettings) => void;
  onViewCard: (studentId: string) => void;
  highestMarksMap?: Record<string, number>;
}

export const MarksEntryView: React.FC<MarksEntryViewProps> = ({
  students,
  subjects,
  onUpdateSubjects,
  classSubjects,
  onUpdateClassSubjects,
  results,
  onSaveResult,
  settings,
  onUpdateSettings,
  onViewCard,
  highestMarksMap = {},
}) => {
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('ALL');
  const [selectedMediumFilter, setSelectedMediumFilter] = useState<string>('ALL');

  // Filter students based on class and medium
  const filteredStudents = students.filter((s) => {
    const matchClass = selectedClassFilter === 'ALL' || s.className === selectedClassFilter;
    const sMedium = (s.section || '').toUpperCase().trim();
    const isEv = sMedium.includes('EV') || sMedium.includes('ENGLISH');
    const matchMedium =
      selectedMediumFilter === 'ALL' ||
      (selectedMediumFilter === 'English Version' ? isEv : !isEv);
    return matchClass && matchMedium;
  });

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    students[0]?.id || ''
  );
  const [selectedTerm, setSelectedTerm] = useState<string>(
    settings.currentTerm || '1st Term Examination - 2026'
  );

  // If selected student is not in filtered list, switch to first filtered student
  useEffect(() => {
    if (filteredStudents.length > 0) {
      const exists = filteredStudents.some((s) => s.id === selectedStudentId);
      if (!exists) {
        setSelectedStudentId(filteredStudents[0].id);
      }
    }
  }, [selectedClassFilter, selectedMediumFilter]);

  // Local draft marks and attendance
  const [currentMarks, setCurrentMarks] = useState<{
    [subjectId: string]: SubjectMarkEntry;
  }>({});
  const [attendance, setAttendance] = useState({
    schoolDays: 47,
    present: 34,
    absent: 13,
    behaviour: 'Keep it up',
  });
  const [comments, setComments] = useState(
    'Put a little effort to attain excellent result.'
  );

  const [showFormulaDrawer, setShowFormulaDrawer] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [newSubName, setNewSubName] = useState('');
  const [newSubMarks, setNewSubMarks] = useState('100');
  const [newSubOral, setNewSubOral] = useState(true);

  // Current selected student
  const currentStudent = students.find((s) => s.id === selectedStudentId) || filteredStudents[0] || students[0];
  const activeTemplateKey = getClassTemplateKey(currentStudent?.className, currentStudent?.group);
  const activeSubjects = getSubjectsForClass(currentStudent?.className, subjects, classSubjects, currentStudent?.group);
  const isV2Card = isClassResultCardV2(currentStudent?.className);

  const handleUpdateActiveSubjects = (updated: SubjectConfig[]) => {
    if (activeTemplateKey !== 'PRE_PRIMARY' && onUpdateClassSubjects) {
      onUpdateClassSubjects(activeTemplateKey, updated);
    } else {
      onUpdateSubjects(updated);
    }
  };

  // Load existing result when student or term changes
  useEffect(() => {
    if (!currentStudent) return;
    const existing = results.find(
      (r) => r.studentId === currentStudent.id && r.term === selectedTerm
    );
    if (existing) {
      setCurrentMarks(existing.marks || {});
      setAttendance(existing.attendance || {
        schoolDays: 47,
        present: 34,
        absent: 13,
        behaviour: 'Keep it up',
      });
      setComments(existing.comments || 'Put a little effort to attain excellent result.');
    } else {
      // Default empty marks
      const initial: Record<string, SubjectMarkEntry> = {};
      activeSubjects.forEach((s) => {
        initial[s.id] = { written: null, oral: null, ct: null, cq: null, mcq: null, pracOral: null };
      });
      setCurrentMarks(initial);
      setAttendance({
        schoolDays: 47,
        present: 34,
        absent: 13,
        behaviour: 'Keep it up',
      });
      setComments('Put a little effort to attain excellent result.');
    }
  }, [selectedStudentId, selectedTerm, results, currentStudent, activeSubjects]);

  // Handle Mark inputs
  const handleMarkChange = (
    subjectId: string,
    field: 'written' | 'oral' | 'ct' | 'cq' | 'mcq' | 'pracOral',
    value: string
  ) => {
    const num = value === '' ? null : Math.max(0, Number(value));
    setCurrentMarks((prev) => ({
      ...prev,
      [subjectId]: {
        ...prev[subjectId],
        [field]: num,
      },
    }));
  };

  // Modify subject total marks (e.g. change 100 to 50 or 50 to 100 directly)
  const handleSubjectTotalChange = (subjectId: string, newTotal: number) => {
    const updated = activeSubjects.map((s) =>
      s.id === subjectId ? { ...s, totalMarks: newTotal } : s
    );
    handleUpdateActiveSubjects(updated);
  };

  // Compute live result
  const existingResult = results.find(
    (r) => r.studentId === currentStudent?.id && r.term === selectedTerm
  );

  const draftResult: ExamResult = {
    id: existingResult?.id || `res-${currentStudent?.id}-${selectedTerm}`,
    studentId: currentStudent?.id || '',
    term: selectedTerm,
    marks: currentMarks,
    attendance,
    comments,
    isCompleted: existingResult?.isCompleted || false,
    updatedAt: new Date().toISOString(),
  };

  const currentResult = draftResult;

  const computedResult: ComputedExamResult | null = currentStudent
    ? computeFullExamResult(currentStudent, draftResult, activeSubjects, settings, highestMarksMap)
    : null;

  // Handle Save
  const handleSave = () => {
    if (!currentStudent) return;
    onSaveResult(draftResult);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  // Navigate next / prev student within filtered list
  const currentIndex = filteredStudents.findIndex((s) => s.id === selectedStudentId);
  const handlePrev = () => {
    if (currentIndex > 0) {
      setSelectedStudentId(filteredStudents[currentIndex - 1].id);
    }
  };
  const handleNext = () => {
    if (currentIndex < filteredStudents.length - 1) {
      setSelectedStudentId(filteredStudents[currentIndex + 1].id);
    }
  };

  // Add new subject
  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    const newSubject: SubjectConfig = {
      id: `sub-${Date.now()}`,
      name: newSubName.trim(),
      totalMarks: Number(newSubMarks) || 100,
      hasWritten: true,
      hasOral: newSubOral,
      writtenWeight: settings.calculationRules.writtenOralWeight,
      hasCt: settings.calculationRules.enableCt,
      ctWeight: settings.calculationRules.ctWeight,
      passPercentage: 33,
    };
    handleUpdateActiveSubjects([...activeSubjects, newSubject]);
    setNewSubName('');
    setShowSubjectModal(false);
  };

  // Delete subject
  const handleDeleteSubject = (subId: string) => {
    if (confirm('Delete this subject?')) {
      handleUpdateActiveSubjects(activeSubjects.filter((s) => s.id !== subId));
    }
  };

  // Calculate absent automatically when schoolDays or present changes
  const handleDaysChange = (field: 'schoolDays' | 'present', val: number) => {
    const updated = { ...attendance, [field]: val };
    if (field === 'schoolDays' || field === 'present') {
      const absent = Math.max(0, updated.schoolDays - updated.present);
      updated.absent = absent;
    }
    setAttendance(updated);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner: Class Filter, Medium Filter, Student Selector, Term, & Quick Actions */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Filters & Student Navigation */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrev}
                disabled={currentIndex <= 0}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed"
                title="Previous Student"
              >
                <ChevronLeft className="w-5 h-5 text-slate-700" />
              </button>
              <button
                onClick={handleNext}
                disabled={currentIndex >= filteredStudents.length - 1}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed"
                title="Next Student"
              >
                <ChevronRight className="w-5 h-5 text-slate-700" />
              </button>
            </div>

            {/* Class Filter */}
            <div className="min-w-[160px]">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Class Filter</label>
              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:bg-white"
              >
                <option value="ALL">All Classes ({students.length})</option>
                {STANDARD_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            {/* Medium Filter */}
            <div className="min-w-[145px]">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Medium</label>
              <select
                value={selectedMediumFilter}
                onChange={(e) => setSelectedMediumFilter(e.target.value)}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:bg-white"
              >
                <option value="ALL">All Mediums</option>
                <option value="Bangla Medium">Bangla Medium</option>
                <option value="English Version">English Version</option>
              </select>
            </div>

            {/* Student Select Dropdown */}
            <div className="min-w-[230px]">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Student Select ({filteredStudents.length})
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-600 focus:bg-white"
              >
                {filteredStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    Roll {s.roll} | {s.name} ({s.section})
                  </option>
                ))}
              </select>
            </div>

            {/* Term Dropdown */}
            <div className="min-w-[170px]">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Term</label>
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-slate-800 focus:ring-2 focus:ring-blue-600"
              >
                <option value="1st Term Examination - 2026">1st Term Examination - 2026</option>
                <option value="2nd Term Examination - 2026">2nd Term Examination - 2026</option>
                <option value="3rd Term Examination - 2026">3rd Term Examination - 2026</option>
                <option value="4th Term Examination - 2026">4th Term Examination - 2026</option>
                <option value="Half Yearly Examination - 2026">Half Yearly Examination - 2026</option>
                <option value="Pre-Test Examination - 2026">Pre-Test Examination - 2026</option>
                <option value="Test Examination - 2026">Test Examination - 2026</option>
                <option value="Annual Examination - 2026">Annual Examination - 2026</option>
              </select>
            </div>
          </div>

          {/* Action Buttons: Formula Settings, Preview, Save */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowFormulaDrawer(!showFormulaDrawer)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                showFormulaDrawer
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Formula ({settings.calculationRules.writtenOralWeight}% + {settings.calculationRules.enableCt ? `${settings.calculationRules.ctWeight}% CT` : '0% CT'})</span>
            </button>
            <button
              onClick={() => onViewCard(currentStudent.id)}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const updated = {
                  ...currentResult,
                  isCompleted: !currentResult.isCompleted,
                  updatedAt: new Date().toISOString(),
                };
                onSaveResult(updated);
                setSaveToast(true);
                setTimeout(() => setSaveToast(false), 2500);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors ${
                currentResult.isCompleted
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
              }`}
            >
              <span>{currentResult.isCompleted ? '✓ Completed (সম্পূর্ণ)' : '⏳ Incomplete (অসম্পূর্ণ)'}</span>
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white flex items-center gap-1.5 shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Changes (Save)</span>
            </button>
          </div>
        </div>

        {/* Success toast notification */}
        {saveToast && (
          <div className="mt-3 p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Saved successfully!</span>
          </div>
        )}

        {/* Dynamic Formula Settings Bar (Collapsible) */}
        {showFormulaDrawer && (
          <div className="mt-4 pt-4 border-t border-slate-200 bg-slate-50/70 p-4 rounded-xl border">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Formula Weights (Written, Oral, CT)</h4>
              </div>
              <span className="text-[11px] text-slate-500">Configure Global Weights</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {/* Written + Oral Weight */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs">
                <label className="block font-semibold text-slate-700 mb-1">
                  Written + Oral Weight (%):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={settings.calculationRules.writtenOralWeight}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        calculationRules: {
                          ...settings.calculationRules,
                          writtenOralWeight: Number(e.target.value) || 80,
                        },
                      })
                    }
                    className="w-20 px-2 py-1 border border-slate-300 rounded font-bold text-blue-700 text-sm"
                  />
                  <span className="text-slate-500">% ( ISC Default)</span>
                </div>
              </div>
              {/* CT Weight */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs">
                <label className="block font-semibold text-slate-700 mb-1">
                    Class Test (CT) Weight (%):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="50"
                    disabled={!settings.calculationRules.enableCt}
                    value={settings.calculationRules.ctWeight}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        calculationRules: {
                          ...settings.calculationRules,
                          ctWeight: Number(e.target.value) || 20,
                        },
                      })
                    }
                    className="w-20 px-2 py-1 border border-slate-300 rounded font-bold text-blue-700 text-sm disabled:bg-slate-100"
                  />
                  <span className="text-slate-500">% ( ISC Default)</span>
                </div>
              </div>
              {/* Toggle CT */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs flex flex-col justify-between">
                <span className="font-semibold text-slate-700">Enable (CT) Test:</span>
                <label className="inline-flex items-center cursor-pointer mt-1">
                  <input
                    type="checkbox"
                    checked={settings.calculationRules.enableCt}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        calculationRules: {
                          ...settings.calculationRules,
                          enableCt: e.target.checked,
                          writtenOralWeight: e.target.checked ? 80 : 100,
                        },
                      })
                    }
                    className="sr-only peer"
                  />
                  <div className="relative w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  <span className="ms-2 font-medium text-slate-800 text-xs">
                    {settings.calculationRules.enableCt ? ' (Active)' : ' (100% Weight)'}
                  </span>
                </label>
              </div>
              {/* Toggle Oral */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs flex flex-col justify-between">
                <span className="font-semibold text-slate-700">Enable (Oral) Test:</span>
                <label className="inline-flex items-center cursor-pointer mt-1">
                  <input
                    type="checkbox"
                    checked={settings.calculationRules.enableOral}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        calculationRules: {
                          ...settings.calculationRules,
                          enableOral: e.target.checked,
                        },
                      })
                    }
                    className="sr-only peer"
                  />
                  <div className="relative w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  <span className="ms-2 font-medium text-slate-800 text-xs">
                    {settings.calculationRules.enableOral ? ' (Active)' : ' (Disabled)'}
                  </span>
                </label>
              </div>
            </div>
            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs pt-2 border-t border-slate-200">
              <span className="font-semibold text-slate-600">Presets:</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    calculationRules: {
                      ...settings.calculationRules,
                      writtenOralWeight: 80,
                      ctWeight: 20,
                      enableCt: true,
                      enableOral: true,
                    },
                  })
                }
                className="px-2.5 py-1 bg-white border border-slate-300 hover:border-blue-500 rounded font-medium text-slate-700"
              >
                ISC Standard
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    calculationRules: {
                      ...settings.calculationRules,
                      writtenOralWeight: 100,
                      ctWeight: 0,
                      enableCt: false,
                      enableOral: true,
                    },
                  })
                }
                className="px-2.5 py-1 bg-white border border-slate-300 hover:border-blue-500 rounded font-medium text-slate-700"
              >
                Direct Marks
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Real-time Summary Cards Header */}
      {computedResult && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs">
            <div className="text-[11px] font-semibold text-slate-500">Obtained</div>
            <div className="text-xl font-black text-blue-700 mt-0.5">
              {computedResult.totalObtained}
              <span className="text-xs font-normal text-slate-400 ml-1">
                / {computedResult.totalMarksPossible}
              </span>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs">
            <div className="text-[11px] font-semibold text-slate-500">Result (CGPA)</div>
            <div className="text-xl font-black text-indigo-700 mt-0.5">
              {computedResult.cgpa.toFixed(2)}
              <span className="text-xs font-bold text-indigo-900 ml-2">
                [{computedResult.letterGrade}]
              </span>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs">
            <div className="text-[11px] font-semibold text-slate-500">Overall (Percentage)</div>
            <div className="text-xl font-black text-slate-800 mt-0.5">
              {computedResult.obtainedPercentage}%
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs">
            <div className="text-[11px] font-semibold text-slate-500">Status</div>
            <div className="mt-0.5 flex items-center gap-1.5">
              {computedResult.isPassed ? (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  Passed (PASSED)
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800">
                  Failed ({computedResult.failedCount} failed)
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Marks Entry Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base flex flex-wrap items-center gap-2">
              <Calculator className="w-5 h-5 text-blue-600" />
              <span>Marks Entry</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                {getClassTemplateLabel(activeTemplateKey)} ({activeSubjects.length} Subjects)
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Written, {isV2Card ? 'Prac./Oral' : 'Oral'} and CT entry, weighted scaling applied automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSubjectModal(true)}
            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Subject</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/90 text-slate-700 font-bold border-b border-slate-300">
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3 min-w-[170px]">Subject (Total)</th>
                {isClassNine(currentStudent?.className) ? (
                  <>
                    <th className="py-2.5 px-3 w-20 text-center">CQ</th>
                    <th className="py-2.5 px-3 w-20 text-center">MCQ</th>
                    <th className="py-2.5 px-3 w-20 text-center">Prac./Oral</th>
                  </>
                ) : (
                  <>
                    <th className="py-2.5 px-3 w-24 text-center">WRITTEN</th>
                    {settings.calculationRules.enableOral && (
                      <th className="py-2.5 px-3 w-20 text-center">{isV2Card ? 'Prac./Oral' : 'ORAL'}</th>
                    )}
                  </>
                )}
                <th className="py-2.5 px-3 w-20 text-center bg-slate-50">Total</th>
                <th className="py-2.5 px-2 w-28 text-center bg-blue-50/50 text-blue-900">
                  <div className="flex flex-col items-center">
                    <span>Total</span>
                    <div className="flex items-center gap-0.5 mt-0.5" title="Edit Weight">
                      <span className="text-[10px] text-slate-400 font-bold">(</span>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={settings.calculationRules.writtenOralWeight}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            calculationRules: {
                              ...settings.calculationRules,
                              writtenOralWeight: Number(e.target.value) || 80,
                            },
                          })
                        }
                        className="w-10 px-1 py-0 text-center font-bold text-blue-800 bg-white border border-blue-300 rounded text-xs focus:ring-1 focus:ring-blue-500"
                      />
                      <span className="text-[10px] text-slate-400 font-bold">%)</span>
                    </div>
                  </div>
                </th>
                {settings.calculationRules.enableCt && (
                  <th className="py-2.5 px-2 w-28 text-center bg-indigo-50/50 text-indigo-900">
                    <div className="flex flex-col items-center">
                      <span>CT</span>
                      <div className="flex items-center gap-0.5 mt-0.5" title="Edit CT Weight">
                        <span className="text-[10px] text-slate-400 font-bold">(</span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={settings.calculationRules.ctWeight}
                          onChange={(e) =>
                            onUpdateSettings({
                              ...settings,
                              calculationRules: {
                                ...settings.calculationRules,
                                ctWeight: Number(e.target.value) || 0,
                                enableCt: Number(e.target.value) > 0,
                              },
                            })
                          }
                          className="w-10 px-1 py-0 text-center font-bold text-indigo-800 bg-white border border-indigo-300 rounded text-xs focus:ring-1 focus:ring-indigo-500"
                        />
                        <span className="text-[10px] text-slate-400 font-bold">%)</span>
                      </div>
                    </div>
                  </th>
                )}
                <th className="py-2.5 px-3 w-24 text-center bg-emerald-50/50 font-bold text-emerald-950">
                  Total Obt.
                </th>
                <th className="py-2.5 px-3 w-16 text-center">Obt %</th>
                <th className="py-2.5 px-3 w-16 text-center">Grade</th>
                <th className="py-2.5 px-3 w-16 text-center">GP</th>
                <th className="py-2.5 px-2 w-12 text-center">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {activeSubjects.map((sub, idx) => {
                const isNine = isClassNine(currentStudent?.className);
                const markEntry = currentMarks[sub.id] || { written: null, oral: null, ct: null, cq: null, mcq: null, pracOral: null };
                const computed = computeSubjectMark(sub, markEntry, settings, 0, currentStudent?.className);
                const hasRawInput = isNine
                  ? (markEntry.cq !== null || markEntry.mcq !== null || markEntry.pracOral !== null)
                  : ((sub.hasWritten !== false && markEntry.written !== null) || (sub.hasOral && markEntry.oral !== null));
                const maxCtMarks = Math.round((sub.totalMarks * settings.calculationRules.ctWeight) / 100);
                return (
                  <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Index */}
                    <td className="py-2.5 px-3 text-center text-slate-500 font-medium">
                      {idx + 1}
                    </td>
                    {/* Subject Name and configurable Total Marks */}
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{sub.name}</div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                        <span>Total:</span>
                        <select
                          value={sub.totalMarks}
                          onChange={(e) =>
                            handleSubjectTotalChange(sub.id, Number(e.target.value))
                          }
                          className="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-slate-700"
                        >
                          <option value={100}>100 marks</option>
                          <option value={50}>50 marks</option>
                          <option value={75}>75 marks</option>
                          <option value={25}>25 marks</option>
                        </select>
                      </div>
                    </td>
                    {isNine ? (
                      <>
                        <td className="py-2 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            max={sub.totalMarks}
                            step="1"
                            placeholder="0"
                            value={markEntry.cq !== undefined && markEntry.cq !== null ? markEntry.cq : ''}
                            onChange={(e) => handleMarkChange(sub.id, 'cq', e.target.value)}
                            className="w-16 px-2 py-1 text-center font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-hidden"
                          />
                        </td>
                        <td className="py-2 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            max={sub.totalMarks}
                            step="1"
                            placeholder="0"
                            value={markEntry.mcq !== undefined && markEntry.mcq !== null ? markEntry.mcq : ''}
                            onChange={(e) => handleMarkChange(sub.id, 'mcq', e.target.value)}
                            className="w-16 px-2 py-1 text-center font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-hidden"
                          />
                        </td>
                        <td className="py-2 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            max={sub.totalMarks}
                            step="1"
                            placeholder="0"
                            value={markEntry.pracOral !== undefined && markEntry.pracOral !== null ? markEntry.pracOral : ''}
                            onChange={(e) => handleMarkChange(sub.id, 'pracOral', e.target.value)}
                            className="w-16 px-2 py-1 text-center font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-hidden"
                          />
                        </td>
                      </>
                    ) : (
                      <>
                        {/* Written input */}
                        <td className="py-2 px-3 text-center">
                          {sub.hasWritten !== false ? (
                            <input
                              type="number"
                              min="0"
                              max={sub.totalMarks}
                              step="1"
                              placeholder="0"
                              value={markEntry.written !== null ? markEntry.written : ''}
                              onChange={(e) => handleMarkChange(sub.id, 'written', e.target.value)}
                              className="w-16 px-2 py-1 text-center font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-hidden"
                            />
                          ) : (
                            <span className="text-slate-400 font-bold">-</span>
                          )}
                        </td>
                        {/* Oral input */}
                        {settings.calculationRules.enableOral && (
                          <td className="py-2 px-3 text-center">
                            {sub.hasOral ? (
                              <input
                                type="number"
                                min="0"
                                max={sub.totalMarks}
                                step="1"
                                placeholder="0"
                                value={markEntry.oral !== null ? markEntry.oral : ''}
                                onChange={(e) => handleMarkChange(sub.id, 'oral', e.target.value)}
                                className="w-16 px-2 py-1 text-center font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-hidden"
                              />
                            ) : (
                              <span className="text-slate-400 font-bold">-</span>
                            )}
                          </td>
                        )}
                      </>
                    )}
                    {/* Total (Written + Oral) - Auto - NO POINT */}
                    <td className="py-2 px-3 text-center font-bold text-slate-800 bg-slate-50">
                      {hasRawInput ? computed.totalRaw : '-'}
                    </td>
                    {/* Total (80%) - Auto - NO POINT (User rounding rule) */}
                    <td className="py-2 px-3 text-center font-semibold text-blue-900 bg-blue-50/40">
                      {hasRawInput ? computed.totalWeighted : '-'}
                    </td>
                    {/* CT input */}
                    {settings.calculationRules.enableCt && (
                      <td className="py-2 px-3 text-center">
                        {sub.hasCt ? (
                          <input
                            type="number"
                            min="0"
                            max={maxCtMarks}
                            step="1"
                            placeholder="0"
                            value={markEntry.ct !== null ? markEntry.ct : ''}
                            onChange={(e) => handleMarkChange(sub.id, 'ct', e.target.value)}
                            className="w-16 px-2 py-1 text-center font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-hidden"
                          />
                        ) : (
                          <span className="text-slate-400 font-bold">-</span>
                        )}
                      </td>
                    )}
                    {/* Total Obt. Marks - Auto - NO POINT */}
                    <td className="py-2 px-3 text-center font-extrabold text-blue-800 bg-emerald-50/30 text-sm">
                      {computed.totalObtained}
                    </td>
                    {/* Obtained % - Auto */}
                    <td className="py-2 px-3 text-center text-slate-700 font-medium">
                      {computed.obtainedPercentage}%
                    </td>
                    {/* Letter Grade - Auto */}
                    <td className="py-2 px-3 text-center font-bold">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs ${
                          computed.letterGrade === 'A+'
                            ? 'bg-emerald-100 text-emerald-800'
                            : computed.letterGrade === 'A' || computed.letterGrade === 'A-'
                            ? 'bg-blue-100 text-blue-800'
                            : computed.letterGrade === 'B' || computed.letterGrade === 'C'
                            ? 'bg-amber-100 text-amber-800'
                            : computed.letterGrade === 'D'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {computed.letterGrade}
                      </span>
                    </td>
                    {/* Grade Point - Auto */}
                    <td className="py-2 px-3 text-center font-bold text-slate-900">
                      {computed.gradePoint.toFixed(2)}
                    </td>
                    {/* Delete subject */}
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteSubject(sub.id)}
                        className="text-slate-400 hover:text-red-500 p-1 rounded transition-colors"
                        title="Delete Subject"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance & Comments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Left: Attendance Status */}
        <div className="md:col-span-5 bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
          <h4 className="font-bold text-slate-900 text-sm mb-3">
            Exam Attendance (Attendance Status)
          </h4>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Total (School Days):</label>
              <input
                type="number"
                value={attendance.schoolDays}
                onChange={(e) => handleDaysChange('schoolDays', Number(e.target.value))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Present:</label>
              <input
                type="number"
                value={attendance.present}
                onChange={(e) => handleDaysChange('present', Number(e.target.value))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-emerald-700"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Absent (Auto):</label>
              <div className="w-full px-3 py-1.5 border border-slate-200 bg-slate-50 rounded-lg font-bold text-red-600 flex items-center">
                {Math.max(0, attendance.schoolDays - attendance.present)}
              </div>
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">{isV2Card ? 'Conduct & Behaviour:' : 'Behaviour:'}</label>
              <select
                value={attendance.behaviour}
                onChange={(e) => setAttendance({ ...attendance, behaviour: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-800"
              >
                <option value="Keep it up">Keep it up</option>
                <option value="Excellent">Excellent</option>
                <option value="Very Good">Very Good</option>
                <option value="Good">Good</option>
                <option value="Need Improvement">Need Improvement</option>
              </select>
            </div>
          </div>
        </div>
        {/* Right: Comments Box */}
        <div className="md:col-span-7 bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-bold text-slate-900 text-sm">
                Teacher's Remarks (Teacher's Comments)
              </h4>
              <span className="text-[11px] text-slate-400">Add remark</span>
            </div>
            <textarea
              rows={3}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Put a little effort to attain excellent result."
              className="w-full p-2.5 text-xs text-slate-800 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="text-[11px] text-slate-500 font-bold">Comments by Grade:</span>
            {[
              { label: 'A+', text: 'Weldone! Keep it up!' },
              { label: 'A', text: 'Try to do more better!' },
              { label: 'A-', text: 'Pay more attention of your studies.' },
              { label: 'B, C, D', text: 'Needs to improvement.' },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setComments(preset.text)}
                className="text-[10.5px] bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 px-2 py-0.5 rounded cursor-pointer transition-colors font-medium flex items-center gap-1"
              >
                <span className="font-bold text-blue-950 bg-blue-200/80 px-1 py-0.2 rounded text-[10px]">
                  {preset.label}
                </span>
                <span>{preset.text}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Preview of the Result Card */}
      {computedResult && (
        <div className="mt-8 pt-6 border-t border-slate-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <FileDown className="w-5 h-5 text-indigo-600" />
                <span>Result Card (A4 Result Card Preview)</span>
              </h3>
              <p className="text-xs text-slate-500">
                View of how the result card looks before printing or export.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportCardToPDF(computedResult.student.name)}
                className="px-3.5 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                <span>PDF Download</span>
              </button>
              <button
                type="button"
                onClick={triggerPrint}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
            </div>
          </div>
          {/* Printable wrapper */}
          <div className="bg-slate-200/60 p-4 sm:p-6 rounded-2xl overflow-x-auto shadow-inner flex justify-center">
            <div id="printable-root-marks-entry">
              <ResultCard computed={computedResult} settings={settings} onUpdateSettings={onUpdateSettings} />
            </div>
          </div>
        </div>
      )}

      {/* Add New Subject Modal */}
      {showSubjectModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-sm mb-3">Add New Subject</h3>
            <form onSubmit={handleAddSubject} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Subject Name:
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Science, Drawing, Religion"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Total Marks (Total Marks):
                </label>
                <select
                  value={newSubMarks}
                  onChange={(e) => setNewSubMarks(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-semibold"
                >
                  <option value="100">100 marks</option>
                  <option value="50">50 marks</option>
                  <option value="75">75 marks</option>
                  <option value="25">25 marks</option>
                </select>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="newOral"
                  checked={newSubOral}
                  onChange={(e) => setNewSubOral(e.target.checked)}
                  className="rounded text-blue-600"
                />
                <label htmlFor="newOral" className="text-slate-700 font-medium">
                  Has Oral Test (Oral)
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-bold"
                >
                  Add Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
