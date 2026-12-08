import React, { useState } from 'react';
import { Student, SubjectConfig, ExamResult, SchoolSettings, ComputedExamResult, ClassSubjectsMap } from '../types';
import { computeFullExamResult } from '../utils/calculator';
import { getSubjectsForClass } from '../utils/classSubjects';
import { ResultCard } from './ResultCard';
import { exportCardToPDF, triggerPrint } from '../utils/exportUtils';
import { Printer, FileDown, ChevronLeft, ChevronRight, User, Search, Award, CheckCircle2, AlertCircle } from 'lucide-react';

interface ResultCardsViewProps {
  students: Student[];
  subjects: SubjectConfig[];
  classSubjects?: ClassSubjectsMap;
  results: ExamResult[];
  settings: SchoolSettings;
  selectedStudentId?: string;
  onUpdateSettings?: (settings: SchoolSettings) => void;
  onSaveResult?: (result: ExamResult) => void;
}

export const ResultCardsView: React.FC<ResultCardsViewProps> = ({
  students,
  subjects,
  classSubjects,
  results,
  settings,
  selectedStudentId: initialStudentId,
  onUpdateSettings,
  onSaveResult,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialStudentId || students[0]?.id || ''
  );
  const [selectedTerm, setSelectedTerm] = useState<string>(
    settings.currentTerm || '1st Term Examination - 2026'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [selectedMediumFilter, setSelectedMediumFilter] = useState('ALL');

  // Filter students
  const filteredStudents = students.filter((s) => {
    const matchesClass = classFilter === 'ALL' || s.className === classFilter;
    const sMedium = (s.section || '').toUpperCase().trim();
    const isEv = sMedium.includes('EV') || sMedium.includes('ENGLISH');
    const matchesMedium =
      selectedMediumFilter === 'ALL' ||
      (selectedMediumFilter === 'English Version' ? isEv : !isEv);
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.roll.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.studentId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesClass && matchesMedium && matchesSearch;
  });

  const currentStudent = students.find((s) => s.id === selectedStudentId) || filteredStudents[0] || students[0];

  const currentResult: ExamResult = results.find(
    (r) => r.studentId === currentStudent?.id && r.term === selectedTerm
  ) || {
    id: `res-${currentStudent?.id}-${selectedTerm}`,
    studentId: currentStudent?.id || '',
    term: selectedTerm,
    marks: {},
    attendance: { schoolDays: 47, present: 34, absent: 13, behaviour: 'Keep it up' },
    comments: 'Put a little effort to attain excellent result.',
    isCompleted: false,
    updatedAt: new Date().toISOString(),
  };

  const isCompleted = currentResult.isCompleted || false;

  const handleToggleComplete = () => {
    if (onSaveResult) {
      onSaveResult({
        ...currentResult,
        isCompleted: !isCompleted,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const activeSubjects = getSubjectsForClass(currentStudent?.className, subjects, classSubjects);
  const computed: ComputedExamResult | null = currentStudent
    ? computeFullExamResult(currentStudent, currentResult, activeSubjects, settings)
    : null;

  const currentIndex = filteredStudents.findIndex((s) => s.id === currentStudent?.id);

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

  // Distinct classes for filter
  const classes = Array.from(new Set(students.map((s) => s.className)));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Filter and Actions Toolbar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>
            {/* Class filter */}
            <div>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 font-semibold text-slate-700"
              >
                <option value="ALL">All Classes ({students.length})</option>
                {classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            {/* Medium filter */}
            <div>
              <select
                value={selectedMediumFilter}
                onChange={(e) => setSelectedMediumFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 font-semibold text-slate-700"
              >
                <option value="ALL">All Sections (BM / EV)</option>
                <option value="Bangla Medium">Bangla Medium (BM)</option>
                <option value="English Version">English Version (EV)</option>
              </select>
            </div>
            {/* Term selector */}
            <div>
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 font-semibold text-slate-700"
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
            {/* Student Selector */}
            <div className="min-w-[200px]">
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full text-xs font-bold bg-blue-50/70 border border-blue-200 rounded-lg px-3 py-1.5 text-blue-900"
              >
                {filteredStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    Roll: {s.roll} - {s.name}
                  </option>
                ))}
              </select>
            </div>
            {/* Navigation buttons */}
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrev}
                disabled={currentIndex <= 0}
                className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed"
                title="Previous Student"
              >
                <ChevronLeft className="w-4 h-4 text-slate-700" />
              </button>
              <span className="text-xs font-medium text-slate-500 px-1">
                {currentIndex + 1} / {filteredStudents.length}
              </span>
              <button
                onClick={handleNext}
                disabled={currentIndex >= filteredStudents.length - 1}
                className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed"
                title="Next Student"
              >
                <ChevronRight className="w-4 h-4 text-slate-700" />
              </button>
            </div>
          </div>
          {/* Export Actions & Completion Status */}
          <div className="flex items-center gap-2">
            {computed && (
              <>
                <button
                  type="button"
                  onClick={handleToggleComplete}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors ${
                    isCompleted
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
                  }`}
                  title="Toggle result completion status"
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  <span>{isCompleted ? '✓ Completed (সম্পূর্ণ)' : '⏳ Incomplete (অসম্পূর্ণ)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportCardToPDF(currentStudent.name)}
                  className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <FileDown className="w-4 h-4" />
                  <span>PDF Download</span>
                </button>
                <button
                  type="button"
                  onClick={triggerPrint}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      {/* Result Card Preview Area */}
      {computed ? (
        <div className="flex justify-center p-2 sm:p-6 bg-slate-200/60 rounded-2xl overflow-x-auto shadow-inner">
          <div id="printable-root">
            <ResultCard computed={computed} settings={settings} onUpdateSettings={onUpdateSettings} />
          </div>
        </div>
      ) : (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200">
          <User className="w-12 h-12 mx-auto text-slate-400 mb-3" />
          <h3 className="text-sm font-bold text-slate-700">No Student Selected</h3>
          <p className="text-xs text-slate-500 mt-1">Please select a student to view their result card.</p>
        </div>
      )}
    </div>
  );
};
