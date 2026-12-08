import React, { useState } from 'react';
import { Student, SubjectConfig, ExamResult, SchoolSettings, ComputedExamResult, ClassSubjectsMap } from '../types';
import { computeFullExamResult } from '../utils/calculator';
import { getSubjectsForClass, STANDARD_CLASSES } from '../utils/classSubjects';
import { ResultCard } from './ResultCard';
import { triggerPrint } from '../utils/exportUtils';
import { Printer, CheckSquare, Square, Layers, Filter, FileDown } from 'lucide-react';
import html2pdf from 'html2pdf.js';

interface BatchPrintViewProps {
  students: Student[];
  subjects: SubjectConfig[];
  classSubjects?: ClassSubjectsMap;
  results: ExamResult[];
  settings: SchoolSettings;
  highestMarksMap?: Record<string, number>;
}

export const BatchPrintView: React.FC<BatchPrintViewProps> = ({
  students,
  subjects,
  classSubjects,
  results,
  settings,
  highestMarksMap = {},
}) => {
  const classes = ['ALL', ...STANDARD_CLASSES];
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [selectedMedium, setSelectedMedium] = useState('ALL');
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [selectedTerm, setSelectedTerm] = useState(settings.currentTerm);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(
    students.map((s) => s.id)
  );

  const filteredStudents = students.filter((s) => {
    const matchClass = selectedClass === 'ALL' || s.className === selectedClass;
    const sMedium = (s.section || '').toUpperCase().trim();
    const isEv = sMedium.includes('EV') || sMedium.includes('ENGLISH');
    const matchMedium =
      selectedMedium === 'ALL' ||
      (selectedMedium === 'English Version' ? isEv : !isEv);
    const sGroup = (s.group || '').toUpperCase().trim();
    const matchGroup =
      selectedGroup === 'ALL' ||
      sGroup.includes(selectedGroup.toUpperCase());
    return matchClass && matchMedium && matchGroup;
  });

  const handleToggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedStudentIds.length === filteredStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map((s) => s.id));
    }
  };

  // Compile list of selected computed results
  const printableList: ComputedExamResult[] = filteredStudents
    .filter((s) => selectedStudentIds.includes(s.id))
    .map((s) => {
      const res = results.find(
        (r) => r.studentId === s.id && r.term === selectedTerm
      ) || {
        id: `res-${s.id}-${selectedTerm}`,
        studentId: s.id,
        term: selectedTerm,
        marks: {},
        attendance: { schoolDays: 47, present: 34, absent: 13, behaviour: 'Keep it up' },
        comments: 'Put a little effort to attain excellent result.',
        updatedAt: new Date().toISOString(),
      };
      const studentSubjects = getSubjectsForClass(s.className, subjects, classSubjects, s.group);
      return computeFullExamResult(s, res, studentSubjects, settings, highestMarksMap);
    });

  const handleBatchPDF = () => {
    const element = document.getElementById('printable-root');
    if (!element) return;
    const opt = {
      margin: [6, 8, 6, 8] as [number, number, number, number],
      filename: `Class_Results_${selectedClass}_${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
    };
    html2pdf().set(opt).from(element).save();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Controller (Hidden in Print) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-600" />
              <span>Batch Print A4</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Generate batch A4 PDFs for students.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Class filter */}
            <select
              value={selectedClass}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedClass(val);
                const classStudents = students.filter((s) => {
                  const mCls = val === 'ALL' || s.className === val;
                  const sMed = (s.section || '').toUpperCase().trim();
                  const ev = sMed.includes('EV') || sMed.includes('ENGLISH');
                  const mMed = selectedMedium === 'ALL' || (selectedMedium === 'English Version' ? ev : !ev);
                  const sGrp = (s.group || '').toUpperCase().trim();
                  const mGrp = selectedGroup === 'ALL' || sGrp.includes(selectedGroup.toUpperCase());
                  return mCls && mMed && mGrp;
                });
                setSelectedStudentIds(classStudents.map((s) => s.id));
              }}
              className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800"
            >
              <option value="ALL">All Classes ({students.length})</option>
              {classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Medium filter */}
            <select
              value={selectedMedium}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedMedium(val);
                const classStudents = students.filter((s) => {
                  const mCls = selectedClass === 'ALL' || s.className === selectedClass;
                  const sMed = (s.section || '').toUpperCase().trim();
                  const ev = sMed.includes('EV') || sMed.includes('ENGLISH');
                  const mMed = val === 'ALL' || (val === 'English Version' ? ev : !ev);
                  const sGrp = (s.group || '').toUpperCase().trim();
                  const mGrp = selectedGroup === 'ALL' || sGrp.includes(selectedGroup.toUpperCase());
                  return mCls && mMed && mGrp;
                });
                setSelectedStudentIds(classStudents.map((s) => s.id));
              }}
              className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800"
            >
              <option value="ALL">All Sections (BM/EV)</option>
              <option value="Bangla Medium">Bangla Medium</option>
              <option value="English Version">English Version</option>
            </select>

            {/* Group filter (Science, Arts/Humanities, Business, Common) */}
            <select
              value={selectedGroup}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedGroup(val);
                const classStudents = students.filter((s) => {
                  const mCls = selectedClass === 'ALL' || s.className === selectedClass;
                  const sMed = (s.section || '').toUpperCase().trim();
                  const ev = sMed.includes('EV') || sMed.includes('ENGLISH');
                  const mMed = selectedMedium === 'ALL' || (selectedMedium === 'English Version' ? ev : !ev);
                  const sGrp = (s.group || '').toUpperCase().trim();
                  const mGrp = val === 'ALL' || sGrp.includes(val.toUpperCase());
                  return mCls && mMed && mGrp;
                });
                setSelectedStudentIds(classStudents.map((s) => s.id));
              }}
              className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800"
            >
              <option value="ALL">All Groups (Sci/Arts/Com)</option>
              <option value="COMMON">Common</option>
              <option value="SCIENCE">Science</option>
              <option value="HUMANITIES">Humanities / Arts</option>
              <option value="BUSINESS STUDIES">Business Studies</option>
            </select>

            {/* Term selector */}
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800"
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

            <button
              onClick={handleSelectAll}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 flex items-center gap-1.5 cursor-pointer"
            >
              {selectedStudentIds.length === filteredStudents.length ? (
                <>
                  <CheckSquare className="w-4 h-4 text-emerald-600" />
                  <span>Deselect All</span>
                </>
              ) : (
                <>
                  <Square className="w-4 h-4" />
                  <span>Select All ({filteredStudents.length})</span>
                </>
              )}
            </button>
            <button
              onClick={handleBatchPDF}
              disabled={printableList.length === 0}
              className="px-4 py-2 bg-purple-700 hover:bg-purple-800 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md cursor-pointer transition-all"
            >
              <FileDown className="w-4 h-4" />
              <span>PDF Export</span>
            </button>
            <button
              onClick={triggerPrint}
              disabled={printableList.length === 0}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md cursor-pointer transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Print Batch</span>
            </button>
          </div>
        </div>
        {/* Selected students pill checklist */}
        <div className="mt-4 pt-3 border-t border-slate-200">
          <div className="text-xs font-semibold text-slate-600 mb-2">
            Selected Students ({selectedStudentIds.length}/{filteredStudents.length}):
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1 bg-slate-50 rounded-xl border border-slate-200">
            {filteredStudents.map((s) => {
              const isChecked = selectedStudentIds.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleToggleStudent(s.id)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isChecked
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <span>Roll: {s.roll}</span>
                  <span className="font-semibold">{s.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Printable Area - In Print Mode, ONLY this renders and each has page-break */}
      <div id="printable-root" className="space-y-6">
        {printableList.map((computed, index) => (
          <div
            key={computed.student.id}
            className={`print-card-wrapper ${
              index < printableList.length - 1 ? 'page-break' : ''
            }`}
          >
            <div className="bg-slate-200/50 p-2 sm:p-4 rounded-2xl flex justify-center no-print mb-4">
              <span className="text-xs font-bold text-slate-500">
                Print Page {index + 1}: {computed.student.name} (Roll: {computed.student.roll})
              </span>
            </div>
            <div className="flex justify-center">
              <ResultCard computed={computed} settings={settings} isPrintMode={true} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
