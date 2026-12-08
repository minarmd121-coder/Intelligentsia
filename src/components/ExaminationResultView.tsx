import React, { useState } from 'react';
import { Student, SubjectConfig, ExamResult, SchoolSettings, ComputedExamResult, ClassSubjectsMap } from '../types';
import { computeFullExamResult } from '../utils/calculator';
import { getSubjectsForClass, STANDARD_CLASSES, STANDARD_SECTIONS } from '../utils/classSubjects';
import { ResultCard } from './ResultCard';
import { triggerPrint } from '../utils/exportUtils';
import { 
  Search, 
  Printer, 
  FileSpreadsheet, 
  Copy, 
  Columns, 
  Award, 
  FileText, 
  X, 
  CheckCircle2, 
  Eye,
  SlidersHorizontal
} from 'lucide-react';

interface ExaminationResultViewProps {
  students: Student[];
  subjects: SubjectConfig[];
  classSubjects?: ClassSubjectsMap;
  results: ExamResult[];
  settings: SchoolSettings;
  selectedStudentId?: string;
  onUpdateSettings?: (settings: SchoolSettings) => void;
  onSaveResult?: (result: ExamResult) => void;
  highestMarksMap?: Record<string, number>;
}

export const ExaminationResultView: React.FC<ExaminationResultViewProps> = ({
  students,
  subjects,
  classSubjects,
  results,
  settings,
  selectedStudentId: initialStudentId,
  onUpdateSettings,
  onSaveResult,
  highestMarksMap = {},
}) => {
  const [selectedTerm, setSelectedTerm] = useState<string>(
    settings.currentTerm || '1st Term Examination - 2026'
  );
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [selectedSection, setSelectedSection] = useState<string>('ALL');
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    si: true,
    studentId: true,
    roll: true,
    name: true,
    marks: true,
    gpa: true,
    grade: true,
    sectionMerit: true,
    groupMerit: true,
  });
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);
  const [copyAlert, setCopyAlert] = useState(false);

  // Modal for individual student result card preview
  const [previewStudentId, setPreviewStudentId] = useState<string | null>(null);

  // Normalization helpers
  const getNormalizedSection = (sec?: string) => {
    const s = (sec || '').toUpperCase().trim();
    return s.includes('EV') || s.includes('ENGLISH') ? 'ENGLISH VERSION' : 'BANGLA MEDIUM';
  };

  const getNormalizedGroup = (grp?: string) => {
    const g = (grp || '').toUpperCase().trim();
    if (!g || g === 'COMMON' || g.includes('COMMON')) return 'COMMON';
    if (g.includes('SCIENCE') || g === 'SCI') return 'SCIENCE';
    if (g.includes('HUMANITIES') || g.includes('ART') || g === 'HUM') return 'HUMANITIES';
    if (g.includes('BUSINESS') || g.includes('COMMERCE') || g === 'BS') return 'BUSINESS STUDIES';
    return 'COMMON';
  };

  // Distinct dropdown options matching user requirements
  const classes = STANDARD_CLASSES;
  const sections = ['BANGLA MEDIUM', 'ENGLISH VERSION'];
  const groups = ['COMMON', 'SCIENCE', 'BUSINESS STUDIES', 'HUMANITIES'];

  // 1. Compute results for all students
  const computedList = students.map((student) => {
    const res = results.find(
      (r) => r.studentId === student.id && r.term === selectedTerm
    ) || {
      id: `res-${student.id}-${selectedTerm}`,
      studentId: student.id,
      term: selectedTerm,
      marks: {},
      attendance: { schoolDays: 47, present: 34, absent: 13, behaviour: 'Keep it up' },
      comments: 'Put a little effort to attain excellent result.',
      updatedAt: new Date().toISOString(),
    };
    const studentSubjects = getSubjectsForClass(student.className, subjects, classSubjects, student.group);
    const computed = computeFullExamResult(student, res, studentSubjects, settings, highestMarksMap);
    return { student, res, computed };
  });

  // 2. Filter students
  const filteredList = computedList.filter(({ student }) => {
    const matchClass = selectedClass === 'ALL' || student.className === selectedClass;
    const matchSection = selectedSection === 'ALL' || getNormalizedSection(student.section) === selectedSection;
    const matchGroup = selectedGroup === 'ALL' || getNormalizedGroup(student.group) === selectedGroup;
    const matchSearch =
      !searchQuery ||
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.roll.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.studentId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchClass && matchSection && matchGroup && matchSearch;
  });

  // 3. Calculate Section Merit and Group Merit with tie-breaks
  // Section Merit: grouped by section, sorted by totalObtained DESC, cgpa DESC
  const sectionMap = new Map<string, typeof computedList>();
  filteredList.forEach((item) => {
    const sec = item.student.section || 'General';
    if (!sectionMap.has(sec)) sectionMap.set(sec, []);
    sectionMap.get(sec)!.push(item);
  });

  const sectionRankMap = new Map<string, string>();
  sectionMap.forEach((list) => {
    const sorted = [...list].sort((a, b) => {
      if (b.computed.totalObtained !== a.computed.totalObtained) {
        return b.computed.totalObtained - a.computed.totalObtained;
      }
      return b.computed.cgpa - a.computed.cgpa;
    });
    sorted.forEach((item, idx) => {
      sectionRankMap.set(item.student.id, getOrdinalSuffix(idx + 1));
    });
  });

  // Group Merit: grouped by group, sorted by totalObtained DESC, cgpa DESC
  const groupMap = new Map<string, typeof computedList>();
  filteredList.forEach((item) => {
    const grp = item.student.group || 'Common';
    if (!groupMap.has(grp)) groupMap.set(grp, []);
    groupMap.get(grp)!.push(item);
  });

  const groupRankMap = new Map<string, string>();
  groupMap.forEach((list) => {
    const sorted = [...list].sort((a, b) => {
      if (b.computed.totalObtained !== a.computed.totalObtained) {
        return b.computed.totalObtained - a.computed.totalObtained;
      }
      return b.computed.cgpa - a.computed.cgpa;
    });
    sorted.forEach((item, idx) => {
      groupRankMap.set(item.student.id, getOrdinalSuffix(idx + 1));
    });
  });

  function getOrdinalSuffix(n: number): string {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  // Final sorted list for display (by Roll or Section Rank)
  const displayList = [...filteredList].sort((a, b) => {
    const rollA = parseInt(a.student.roll) || 0;
    const rollB = parseInt(b.student.roll) || 0;
    return rollA - rollB;
  });

  // Action handlers
  const handleCopyTable = () => {
    const headers = ['SI', 'Student ID', 'Roll', 'Student Name', 'Obtained Marks', 'GPA', 'Letter Grade', 'Section Merit', 'Group Merit'];
    const rows = displayList.map(({ student, computed }, idx) => [
      idx + 1,
      student.studentId,
      student.roll,
      student.name,
      computed.totalObtained,
      computed.cgpa.toFixed(2),
      computed.letterGrade,
      sectionRankMap.get(student.id) || '-',
      groupRankMap.get(student.id) || '-'
    ]);
    const text = [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
    navigator.clipboard.writeText(text);
    setCopyAlert(true);
    setTimeout(() => setCopyAlert(false), 2500);
  };

  const handleExportExcel = () => {
    const headers = ['SI', 'Student ID', 'Roll', 'Student Name', 'Obtained Marks', 'GPA', 'Letter Grade', 'Section Merit', 'Group Merit'];
    const rows = displayList.map(({ student, computed }, idx) => [
      idx + 1,
      student.studentId,
      student.roll,
      student.name,
      computed.totalObtained,
      computed.cgpa.toFixed(2),
      computed.letterGrade,
      sectionRankMap.get(student.id) || '-',
      groupRankMap.get(student.id) || '-'
    ]);
    
    let csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Examination_Result_${selectedTerm.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const previewStudent = students.find((s) => s.id === previewStudentId);
  const previewResult = results.find((r) => r.studentId === previewStudentId && r.term === selectedTerm) || {
    id: `res-${previewStudentId}-${selectedTerm}`,
    studentId: previewStudentId || '',
    term: selectedTerm,
    marks: {},
    attendance: { schoolDays: 47, present: 34, absent: 13, behaviour: 'Keep it up' },
    comments: 'Put a little effort to attain excellent result.',
    updatedAt: new Date().toISOString(),
  };
  const previewSubjects = previewStudent
    ? getSubjectsForClass(previewStudent.className, subjects, classSubjects)
    : subjects;
  const previewComputed = previewStudent ? computeFullExamResult(previewStudent, previewResult, previewSubjects, settings) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between no-print">
        <div className="font-bold text-sm tracking-wide">
          {settings.schoolName} : {settings.currentSession}
        </div>
        <div className="text-xs text-emerald-200">
          EduTech Soft / Examination Result & Progress Report
        </div>
      </div>

      {/* Main Container Card */}
      <div id="printable-table-root" className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 no-print">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-600" />
              <span>Examination Result / Progress Report</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">Comprehensive student results, GPA, and merit ranking list</p>
          </div>

          {copyAlert && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Table data copied to clipboard!</span>
            </div>
          )}
        </div>

        {/* Toolbar: Filters & Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 no-print">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Term selector */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Term / Exam</label>
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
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

            {/* Class filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Class</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Classes</option>
                {classes.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Section filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Section</label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Sections</option>
                {sections.map((sec) => (
                  <option key={sec} value={sec}>{sec}</option>
                ))}
              </select>
            </div>

            {/* Group filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Group</label>
              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                className="text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Groups</option>
                {groups.map((grp) => (
                  <option key={grp} value={grp}>{grp}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Action Buttons & Search */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyTable}
              className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              title="Copy Table"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copy</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              title="Export to Excel / CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Excel</span>
            </button>
            
            {/* Show / Hide Column Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowColumnDropdown(!showColumnDropdown)}
                className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              >
                <Columns className="w-3.5 h-3.5 text-blue-600" />
                <span>Show/Hide Column</span>
              </button>
              {showColumnDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50 space-y-2 text-xs">
                  <div className="font-bold text-slate-800 border-b pb-1">Toggle Columns</div>
                  {Object.keys(visibleColumns).map((col) => (
                    <label key={col} className="flex items-center gap-2 cursor-pointer capitalize text-slate-700">
                      <input
                        type="checkbox"
                        checked={(visibleColumns as any)[col]}
                        onChange={(e) =>
                          setVisibleColumns({ ...visibleColumns, [col]: e.target.checked })
                        }
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{col.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => triggerPrint()}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              title="Print Report"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            {/* Search Box */}
            <div className="relative min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, ID or roll..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Results Table matching exact required columns */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 text-[11px] font-black uppercase tracking-wider border-b border-slate-200">
                {visibleColumns.si && <th className="p-3 text-center w-12">SI</th>}
                {visibleColumns.studentId && <th className="p-3">Student ID</th>}
                {visibleColumns.roll && <th className="p-3 text-center">Roll</th>}
                {visibleColumns.name && <th className="p-3">Student Name</th>}
                {visibleColumns.marks && <th className="p-3 text-right">Obtained Marks</th>}
                {visibleColumns.gpa && <th className="p-3 text-center">GPA</th>}
                {visibleColumns.grade && <th className="p-3 text-center">Letter Grade</th>}
                {visibleColumns.sectionMerit && <th className="p-3 text-center">Section Merit</th>}
                {visibleColumns.groupMerit && <th className="p-3 text-center">Group Merit</th>}
                <th className="p-3 text-center no-print">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs text-slate-800">
              {displayList.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-500">
                    No students or exam results found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                displayList.map(({ student, computed }, idx) => {
                  const secMerit = sectionRankMap.get(student.id) || '-';
                  const grpMerit = groupRankMap.get(student.id) || '-';

                  return (
                    <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                      {visibleColumns.si && (
                        <td className="p-3 text-center font-mono text-slate-500">{idx + 1}</td>
                      )}
                      {visibleColumns.studentId && (
                        <td className="p-3 font-mono font-bold text-blue-600">{student.studentId}</td>
                      )}
                      {visibleColumns.roll && (
                        <td className="p-3 text-center font-bold text-slate-700">{student.roll}</td>
                      )}
                      {visibleColumns.name && (
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{student.name}</div>
                          <div className="text-[10px] text-slate-500">
                            Class: {student.className} | Sec: {getNormalizedSection(student.section)} | Group: {getNormalizedGroup(student.group)}
                          </div>
                        </td>
                      )}
                      {visibleColumns.marks && (
                        <td className="p-3 text-right font-mono font-bold text-slate-900">
                          {computed.totalObtained} <span className="text-[10px] font-normal text-slate-400">/ {computed.totalMarksPossible}</span>
                        </td>
                      )}
                      {visibleColumns.gpa && (
                        <td className="p-3 text-center font-mono font-bold text-emerald-700">
                          {computed.cgpa.toFixed(2)}
                        </td>
                      )}
                      {visibleColumns.grade && (
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                            computed.letterGrade === 'F' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {computed.letterGrade}
                          </span>
                        </td>
                      )}
                      {visibleColumns.sectionMerit && (
                        <td className="p-3 text-center font-black text-blue-700">
                          {secMerit}
                        </td>
                      )}
                      {visibleColumns.groupMerit && (
                        <td className="p-3 text-center font-black text-indigo-700">
                          {grpMerit}
                        </td>
                      )}
                      <td className="p-3 text-center no-print">
                        <button
                          type="button"
                          onClick={() => setPreviewStudentId(student.id)}
                          className="p-1.5 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 text-[11px] font-bold"
                          title="View & Print Individual Result Card"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Card</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Result Card Modal Preview */}
      {previewStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto no-print">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto relative p-6">
            <button
              onClick={() => setPreviewStudentId(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Individual Student Result Card</h3>
              <button
                onClick={() => triggerPrint()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Card</span>
              </button>
            </div>
            <div id="printable-root">
              {previewComputed && (
                <ResultCard
                  computed={previewComputed}
                  settings={settings}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
