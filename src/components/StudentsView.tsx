import React, { useState, useEffect } from 'react';
import {
  Student,
  ExamResult,
  SubjectConfig,
  SchoolSettings,
  ComputedExamResult,
  SubjectMarkEntry,
  ClassSubjectsMap,
} from '../types';
import {
  computeFullExamResult,
  computeSubjectMark,
} from '../utils/calculator';
import { getSubjectsForClass, isClassResultCardV2, isClassNine } from '../utils/classSubjects';
import {
  Users,
  Search,
  Plus,
  Edit,
  Trash2,
  History,
  User,
  GraduationCap,
  Calendar,
  Phone,
  MapPin,
  CheckCircle2,
  X,
  FileText,
  Calculator,
  Save,
  Printer,
  Sparkles,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import { triggerPrint } from '../utils/exportUtils';

interface StudentsViewProps {
  students: Student[];
  onAddStudent: (student: Student) => void;
  onUpdateStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
  results: ExamResult[];
  onSaveResult?: (result: ExamResult) => void;
  subjects: SubjectConfig[];
  classSubjects?: ClassSubjectsMap;
  settings: SchoolSettings;
  onViewResultCard: (studentId: string) => void;
  onNavigateToMarksEntry?: (studentId: string) => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  students,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  results,
  onSaveResult,
  subjects,
  classSubjects,
  settings,
  onViewResultCard,
  onNavigateToMarksEntry,
}) => {
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [selectedSection, setSelectedSection] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;

  // Sub-module navigation state matching Reference Pictures 5, 6, 7, 8, 9 & 10
  const [activeSubModule, setActiveSubModule] = useState<'main' | 'left-students' | 'subject-assignment' | 'id-cards' | 'quick-update' | 'passwords' | 'birthdays'>('main');
  const [leftStudentTab, setLeftStudentTab] = useState<'mark-left' | 'left-list'>('mark-left');
  const [birthdayTab, setBirthdayTab] = useState<'report' | 'set'>('report');
  const [birthdayDate, setBirthdayDate] = useState('2026-10-01');

  // Unified Student Profile & Result Card Editor Modal
  const [activeStudent, setActiveStudent] = useState<Student | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'profile' | 'marks' | 'history'>('profile');
  const [profileForm, setProfileForm] = useState<Partial<Student>>({});

  // Result card edit state inside modal
  const [modalTerm, setModalTerm] = useState<string>(settings.currentTerm);
  const [modalMarks, setModalMarks] = useState<{
    [subjectId: string]: SubjectMarkEntry;
  }>({});
  const [modalAttendance, setModalAttendance] = useState({
    schoolDays: 47,
    present: 34,
    absent: 13,
    behaviour: 'Keep it up',
  });
  const [modalComments, setModalComments] = useState(
    'Put a little effort to attain excellent result.'
  );
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  // Add new student modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newStudentForm, setNewStudentForm] = useState<Partial<Student>>({});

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

  const classes = Array.from(new Set(students.map((s) => s.className)));
  const sections = ['BANGLA MEDIUM', 'ENGLISH VERSION'];
  const groups = ['COMMON', 'SCIENCE', 'BUSINESS STUDIES', 'HUMANITIES'];

  const normalizeStr = (str: string) =>
    str.toLowerCase().replace(/[\.,\/#!$%\^&\*;:{}=\-_`~()]/g, '').replace(/\s+/g, ' ').trim();

  const filtered = students.filter((s) => {
    const q = search.trim();
    const nq = normalizeStr(q);
    const matchClass = q.length > 0 || selectedClass === 'ALL' || s.className === selectedClass;
    const matchSection = selectedSection === 'ALL' || getNormalizedSection(s.section) === selectedSection;
    const matchQuery =
      !q ||
      normalizeStr(s.name).includes(nq) ||
      normalizeStr(s.roll).includes(nq) ||
      normalizeStr(s.studentId).includes(nq) ||
      normalizeStr(s.fatherName).includes(nq) ||
      (s.motherName && normalizeStr(s.motherName).includes(nq)) ||
      (s.phone && normalizeStr(s.phone).includes(nq));
    return matchClass && matchSection && matchQuery;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const paginatedStudents = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const activeStudentSubjects = getSubjectsForClass(activeStudent?.className, subjects, classSubjects);
  const isActiveV2 = isClassResultCardV2(activeStudent?.className);

  // Open the unified editor when clicking on a student
  const handleOpenStudentEditor = (student: Student, defaultTab: 'profile' | 'marks' | 'history' = 'profile') => {
    setActiveStudent(student);
    setProfileForm({ ...student });
    setActiveModalTab(defaultTab);
    setSaveSuccessMsg('');
    
    // Load marks for the current term
    const existing = results.find(
      (r) => r.studentId === student.id && r.term === modalTerm
    );
    if (existing) {
      setModalMarks(existing.marks || {});
      setModalAttendance(existing.attendance || {
        schoolDays: 47,
        present: 34,
        absent: 13,
        behaviour: 'Keep it up',
      });
      setModalComments(existing.comments || 'Put a little effort to attain excellent result.');
    } else {
      const studentSubs = getSubjectsForClass(student.className, subjects, classSubjects);
      const initial: Record<string, SubjectMarkEntry> = {};
      studentSubs.forEach((s) => {
        initial[s.id] = { written: null, oral: null, ct: null };
      });
      setModalMarks(initial);
      setModalAttendance({
        schoolDays: 47,
        present: 34,
        absent: 13,
        behaviour: 'Keep it up',
      });
      setModalComments('Put a little effort to attain excellent result.');
    }
  };

  // Sync marks whenever modalTerm or activeStudent changes
  useEffect(() => {
    if (!activeStudent) return;
    const existing = results.find(
      (r) => r.studentId === activeStudent.id && r.term === modalTerm
    );
    if (existing) {
      setModalMarks(existing.marks || {});
      setModalAttendance(existing.attendance || {
        schoolDays: 47,
        present: 34,
        absent: 13,
        behaviour: 'Keep it up',
      });
      setModalComments(existing.comments || 'Put a little effort to attain excellent result.');
    } else {
      const initial: Record<string, SubjectMarkEntry> = {};
      activeStudentSubjects.forEach((s) => {
        initial[s.id] = { written: null, oral: null, ct: null };
      });
      setModalMarks(initial);
    }
  }, [modalTerm, activeStudent, results, activeStudentSubjects]);

  // Handle Mark input change in modal
  const handleModalMarkChange = (
    subjectId: string,
    field: 'written' | 'oral' | 'ct' | 'cq' | 'mcq' | 'pracOral',
    value: string
  ) => {
    const num = value === '' ? null : Math.max(0, Math.round(Number(value)));
    setModalMarks((prev) => ({
      ...prev,
      [subjectId]: {
        ...(prev[subjectId] || { written: null, oral: null, ct: null, cq: null, mcq: null, pracOral: null }),
        [field]: num,
      },
    }));
  };

  // Save Profile Info
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.name || !profileForm.roll || !activeStudent) return;
    const updated: Student = {
      ...(profileForm as Student),
      id: activeStudent.id,
      name: profileForm.name.toUpperCase(),
    };
    onUpdateStudent(updated);
    setActiveStudent(updated);
    setSaveSuccessMsg('Profile updated!');
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  // Save Result Card Marks inside Modal
  const handleSaveResultCard = () => {
    if (!activeStudent || !onSaveResult) return;
    const updatedResult: ExamResult = {
      id: `res-${activeStudent.id}-${modalTerm}`,
      studentId: activeStudent.id,
      term: modalTerm,
      marks: modalMarks,
      attendance: modalAttendance,
      comments: modalComments,
      updatedAt: new Date().toISOString(),
    };
    onSaveResult(updatedResult);
    setSaveSuccessMsg('Marks saved!');
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  // Add New Student
  const handleSaveNewStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentForm.name) return;

    const isClass1To9 = (clsName?: string) => {
      const c = (clsName || '').toUpperCase();
      if (c.includes('TEN') || c.includes('10') || c.includes('PRE-PRIMARY') || c.includes('PLAY') || c.includes('NURSERY') || c.includes('KG')) return false;
      return (
        c.includes('CLASS 1') || c.includes('CLASS 2') || c.includes('CLASS 3') ||
        c.includes('CLASS 4') || c.includes('CLASS 5') || c.includes('CLASS 6') ||
        c.includes('CLASS 7') || c.includes('CLASS 8') || c.includes('CLASS 9') ||
        c.includes('ONE') || c.includes('TWO') || c.includes('THREE') ||
        c.includes('FOUR') || c.includes('FIVE') || c.includes('SIX') ||
        c.includes('SEVEN') || c.includes('EIGHT') || c.includes('NINE') ||
        c.includes('BM') || c.includes('SCIENCE') || c.includes('HUMANITIES')
      );
    };

    const is1to9 = isClass1To9(newStudentForm.className);
    const sixDigit = is1to9 ? String(Math.floor(100000 + Math.random() * 900000)) : (newStudentForm.roll || '101');

    const newStudent: Student = {
      id: `std-${Date.now()}`,
      name: newStudentForm.name.toUpperCase(),
      roll: sixDigit,
      studentId: sixDigit,
      className: newStudentForm.className || 'CLASS 1',
      section: newStudentForm.section || 'BANGLA MEDIUM',
      group: newStudentForm.group || 'COMMON',
      session: settings.currentSession,
      fatherName: newStudentForm.fatherName || '',
      motherName: newStudentForm.motherName || '',
      photoUrl: newStudentForm.photoUrl || '',
      createdAt: new Date().toISOString(),
    };
    onAddStudent(newStudent);
    setIsAddModalOpen(false);
  };

  // Live computed result for modal
  const modalDraftResult: ExamResult = activeStudent
    ? {
        id: `res-${activeStudent.id}-${modalTerm}`,
        studentId: activeStudent.id,
        term: modalTerm,
        marks: modalMarks,
        attendance: modalAttendance,
        comments: modalComments,
        updatedAt: new Date().toISOString(),
      }
    : {
        id: '',
        studentId: '',
        term: modalTerm,
        marks: {},
        attendance: { schoolDays: 47, present: 34, absent: 13, behaviour: 'Keep it up' },
        comments: '',
        updatedAt: '',
      };

  const modalComputed: ComputedExamResult | null = activeStudent
    ? computeFullExamResult(activeStudent, modalDraftResult, activeStudentSubjects, settings)
    : null;

  if (activeSubModule === 'birthdays') {
    const filteredBirthdays = students.filter(s => {
      const matchClass = selectedClass === 'ALL' || s.className === selectedClass;
      const matchSec = selectedSection === 'ALL' || getNormalizedSection(s.section) === selectedSection;
      return matchClass && matchSec;
    });

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Banner matching Reference Picture 10 */}
        <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="font-bold text-sm tracking-wide">
            {settings.schoolName} : {settings.currentSession}
          </div>
          <div className="text-xs text-emerald-200">
            EduTech Soft / Student Details
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h1 className="text-lg font-black text-slate-950 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-yellow-600" />
              <span>Student Birthday Management</span>
            </h1>
            <button
              onClick={() => setActiveSubModule('main')}
              className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>&lt; Back</span>
            </button>
          </div>

          {/* Sub Tabs matching Reference Picture 10 */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <button
              onClick={() => setBirthdayTab('report')}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                birthdayTab === 'report'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-emerald-800 text-white hover:bg-emerald-900'
              }`}
            >
              Birthday Report
            </button>
            <button
              onClick={() => setBirthdayTab('set')}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                birthdayTab === 'set'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-emerald-800 text-white hover:bg-emerald-900'
              }`}
            >
              Set Birthday
            </button>
          </div>

          {birthdayTab === 'report' ? (
            <div className="space-y-6">
              <div className="text-xs font-black text-emerald-800 uppercase tracking-wide">
                Student's Birthday Report:
              </div>

              {/* Filter Row matching Reference Picture 10 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={birthdayDate}
                    onChange={(e) => setBirthdayDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Class</label>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                  >
                    <option value="ALL">All Classes</option>
                    {classes.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Section</label>
                  <select
                    value={selectedSection}
                    onChange={(e) => setSelectedSection(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                  >
                    <option value="ALL">All Sections</option>
                    {sections.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {/* Birthday Report Output Card */}
              <div className="border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="text-xs font-black text-slate-900 uppercase">
                  BIRTHDAY REPORT Date: {birthdayDate}
                </div>

                {/* Table Tools */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <button onClick={() => alert('Report copied to clipboard.')} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">Copy</button>
                    <button onClick={() => alert('Excel export generated.')} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">Excel</button>
                    <button onClick={() => alert('Column customization dialog.')} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">Show/Hide Column</button>
                    <button onClick={() => window.print()} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">Print</button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Search:</span>
                    <input
                      type="text"
                      placeholder="Search..."
                      className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                {/* Birthday Table */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-[11px] font-bold text-slate-700 uppercase">
                        <th className="p-3 border-b border-slate-200 w-12 text-center"><input type="checkbox" defaultChecked /></th>
                        <th className="p-3 border-b border-slate-200">ID</th>
                        <th className="p-3 border-b border-slate-200">Student Name</th>
                        <th className="p-3 border-b border-slate-200">Class</th>
                        <th className="p-3 border-b border-slate-200">Section</th>
                        <th className="p-3 border-b border-slate-200">Roll No.</th>
                        <th className="p-3 border-b border-slate-200">Mobile</th>
                        <th className="p-3 border-b border-slate-200">Date of Birth</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs text-slate-800">
                      {filteredBirthdays.length > 0 ? (
                        filteredBirthdays.map((st, idx) => (
                          <tr key={st.id} className="hover:bg-slate-50">
                            <td className="p-3 text-center"><input type="checkbox" defaultChecked /></td>
                            <td className="p-3 font-mono text-slate-600">{st.studentId}</td>
                            <td className="p-3 font-bold">{st.name}</td>
                            <td className="p-3 text-slate-600">{st.className}</td>
                            <td className="p-3 text-slate-600">{st.section}</td>
                            <td className="p-3 font-semibold">{st.roll}</td>
                            <td className="p-3 font-mono text-slate-600">017000000{idx}</td>
                            <td className="p-3 font-medium text-emerald-700">15-05-2012</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={8} className="p-8 text-center text-slate-500 italic">No data available in table</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="text-xs text-slate-500 pt-2">
                  Showing 0 to {filteredBirthdays.length} of {filteredBirthdays.length} entries
                </div>
              </div>

              {/* SMS Notification Option matching Reference Picture 11 */}
              <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-4 shadow-sm">
                <div className="text-xs font-black text-slate-900 uppercase tracking-wide border-b border-slate-100 pb-2">
                  SMS NOTIFICATION OPTION:
                </div>
                <div className="space-y-3">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded text-emerald-600 w-4 h-4" />
                    <span>Send SMS to Student (Default SMS Number):</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input type="checkbox" className="rounded text-emerald-600 w-4 h-4" />
                    <span>Send SMS to Father Mobile:</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input type="checkbox" className="rounded text-emerald-600 w-4 h-4" />
                    <span>Send SMS to Mother Mobile:</span>
                  </label>
                </div>
                <div className="pt-2 text-center">
                  <button
                    onClick={() => alert('Birthday greeting SMS dispatch initiated.')}
                    className="px-8 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer"
                  >
                    Send SMS
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-8 text-center">
              <h3 className="font-bold text-slate-800 text-sm">Set Student Date of Birth</h3>
              <p className="text-xs text-slate-500">Configure individual student birth dates for automated birthday reports and greetings.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeSubModule === 'passwords') {
    const filteredPasswords = students.filter(s => {
      const matchClass = selectedClass === 'ALL' || s.className === selectedClass;
      const matchSec = selectedSection === 'ALL' || getNormalizedSection(s.section) === selectedSection;
      return matchClass && matchSec;
    });

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Banner matching Reference Picture 9 */}
        <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="font-bold text-sm tracking-wide">
            {settings.schoolName} : {settings.currentSession}
          </div>
          <div className="text-xs text-emerald-200">
            EduTech Soft / Student Details
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-rose-600" />
              <span>Student Password Generation</span>
            </h1>
            <div className="flex items-center gap-2">
              <button
                onClick={() => alert('Default passwords (e.g. 123456) assigned to all filtered students.')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
              >
                Set Default Password
              </button>
              <button
                onClick={() => alert('Login credentials SMS dispatch initiated for parents.')}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
              >
                Send Login SMS
              </button>
              <button
                onClick={() => setActiveSubModule('main')}
                className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>&lt; Back</span>
              </button>
            </div>
          </div>

          {/* Filter Container matching Reference Picture 9 */}
          <div className="space-y-4 pt-2">
            <div className="border-b-2 border-emerald-700 pb-1 font-black text-xs text-emerald-800 uppercase tracking-wide">
              Manage Passwords
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Class</label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                >
                  <option value="ALL">All Classes</option>
                  {classes.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Section</label>
                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                >
                  <option value="ALL">All Sections</option>
                  {sections.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <button
                  onClick={() => {}}
                  className="px-6 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-lg text-xs shadow-sm transition-all cursor-pointer h-[38px] w-full sm:w-auto"
                >
                  SEARCH
                </button>
              </div>
            </div>

            {/* Students Table for Passwords */}
            <div className="overflow-x-auto mt-6 border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-[11px] font-bold text-slate-700 uppercase">
                    <th className="p-3 border-b border-slate-200">Roll</th>
                    <th className="p-3 border-b border-slate-200">Student Name</th>
                    <th className="p-3 border-b border-slate-200">Student ID / Username</th>
                    <th className="p-3 border-b border-slate-200">Class & Section</th>
                    <th className="p-3 border-b border-slate-200">Password Status</th>
                    <th className="p-3 border-b border-slate-200 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs text-slate-800">
                  {filteredPasswords.slice(0, 15).map((st, idx) => (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold">{st.roll}</td>
                      <td className="p-3 font-bold">{st.name}</td>
                      <td className="p-3 font-mono text-slate-600">{st.studentId}</td>
                      <td className="p-3 text-slate-600">{st.className} - {st.section}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">Generated (123456)</span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => alert(`Reset password for ${st.name}`)}
                          className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded font-bold text-[10px]"
                        >
                          Reset Password
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredPasswords.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-500">No students found matching criteria.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeSubModule === 'quick-update') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Banner matching Reference Picture 8 */}
        <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="font-bold text-sm tracking-wide">
            {settings.schoolName} : {settings.currentSession}
          </div>
          <div className="text-xs text-emerald-200">
            EduTech Soft / Student Details
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Edit className="w-5 h-5 text-amber-600" />
              <span>Quick Student Info Update</span>
            </h1>
            <button
              onClick={() => setActiveSubModule('main')}
              className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>&lt; Back</span>
            </button>
          </div>

          {/* Filter Container matching Reference Picture 8 */}
          <div className="space-y-4 pt-2">
            <div className="border-b-2 border-emerald-700 pb-1 font-black text-xs text-emerald-800 uppercase tracking-wide">
              Quick Student Info Update
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Class</label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                >
                  <option value="ALL">All Classes</option>
                  {classes.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Section</label>
                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                >
                  <option value="ALL">All Sections</option>
                  {sections.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <button
                  onClick={() => alert('Search executed. Click any student row in directory to edit details instantly.')}
                  className="px-6 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-lg text-xs shadow-sm transition-all cursor-pointer h-[38px] w-full sm:w-auto"
                >
                  SEARCH
                </button>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-8 text-center border border-slate-200 mt-6">
              <p className="text-xs text-slate-500">Select class and section above and click SEARCH to view and update student records instantly.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeSubModule === 'id-cards') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Banner matching Reference Picture 7 */}
        <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="font-bold text-sm tracking-wide">
            {settings.schoolName} : {settings.currentSession}
          </div>
          <div className="text-xs text-emerald-200">
            EduTech Soft / Student Details
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-cyan-600" />
              <span>ID Card Management</span>
            </h1>
            <div className="flex items-center gap-3">
              <button
                onClick={() => alert('Generating ID Cards for selected filter...')}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-xl text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Print ID Cards</span>
              </button>
              <button
                onClick={() => setActiveSubModule('main')}
                className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>&lt; Back</span>
              </button>
            </div>
          </div>

          {/* Filter Container matching Reference Picture 7 (Yellowish/Amber light tint) */}
          <div className="bg-amber-50/40 border border-amber-200/60 rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Student</label>
                <input
                  type="text"
                  placeholder="Search Student by ID/ Mobile/ Name"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Group *</label>
                <select className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="All">All</option>
                  <option value="COMMON">COMMON</option>
                  <option value="SCIENCE">SCIENCE</option>
                  <option value="BUSINESS STUDIES">BUSINESS STUDIES</option>
                  <option value="HUMANITIES">HUMANITIES</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Class *</label>
                <select className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="">Select Class</option>
                  {classes.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Section</label>
                <select className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="">Select Section</option>
                  {sections.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-8 text-center border border-slate-200">
            <p className="text-xs text-slate-500">Please select class and group to generate and print student ID cards with barcodes.</p>
          </div>
        </div>
      </div>
    );
  }

  if (activeSubModule === 'subject-assignment') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Banner matching Reference Picture 6 */}
        <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="font-bold text-sm tracking-wide">
            {settings.schoolName} : {settings.currentSession}
          </div>
          <div className="text-xs text-emerald-200">
            EduTech Soft / Student Details
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h1 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-emerald-700" />
              <span>Student Subject Assignment:</span>
            </h1>
            <div className="flex items-center gap-3">
              <button
                onClick={() => alert('Default subjects set for all students successfully.')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm transition-all cursor-pointer"
              >
                Set Default Subjects
              </button>
              <button
                onClick={() => setActiveSubModule('main')}
                className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>&lt; Back</span>
              </button>
            </div>
          </div>

          {/* Filter Container matching Reference Picture 6 (Yellowish/Amber light tint) */}
          <div className="bg-amber-50/40 border border-amber-200/60 rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Student</label>
                <input
                  type="text"
                  placeholder="Search Student by ID/ Mobile/ Name"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Year</label>
                <select className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="All">All</option>
                  <option value="2026">2026</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Group</label>
                <select className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="All">All</option>
                  <option value="Common">Common</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Class</label>
                <select className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="">Select Class</option>
                  {classes.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Select Section</label>
                <select className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="">Select Section</option>
                  {sections.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-8 text-center border border-slate-200">
            <p className="text-xs text-slate-500">Please select class and section or search student to manage subject assignments.</p>
          </div>
        </div>
      </div>
    );
  }

  if (activeSubModule === 'left-students') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Banner matching Reference Picture 5 */}
        <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="font-bold text-sm tracking-wide">
            {settings.schoolName} : {settings.currentSession}
          </div>
          <div className="text-xs text-emerald-200">
            EduTech Soft / Student Details
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h1 className="text-lg font-black text-slate-900">Manage Left Students</h1>
            <button
              onClick={() => setActiveSubModule('main')}
              className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>&lt; Back</span>
            </button>
          </div>

          {/* Sub Tabs matching Reference Picture 5 */}
          <div className="flex border-b border-slate-200 gap-2">
            <button
              onClick={() => setLeftStudentTab('mark-left')}
              className={`px-5 py-2.5 text-xs font-bold rounded-t-lg transition-all cursor-pointer ${
                leftStudentTab === 'mark-left'
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              MARK LEFT/ ARCHIVE NOW
            </button>
            <button
              onClick={() => setLeftStudentTab('left-list')}
              className={`px-5 py-2.5 text-xs font-bold rounded-t-lg transition-all cursor-pointer ${
                leftStudentTab === 'left-list'
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              LEFT STUDENTS/ RE-ADMIT
            </button>
          </div>

          {/* SEARCH STUDENTS Section */}
          <div className="space-y-4 pt-2">
            <div className="border-b-2 border-emerald-700 pb-1 font-black text-xs text-emerald-800 uppercase tracking-wide">
              Search Students
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Select Course</label>
                <select className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="">Select Course</option>
                  {classes.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Select Batch</label>
                <select className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="">All Batch</option>
                  <option value="2026">2026 Batch</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Select Shift</label>
                <select className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="">All Shifts</option>
                  <option value="Morning">Morning</option>
                  <option value="Day">Day</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Search By</label>
                <select className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800">
                  <option value="Any">Any</option>
                  <option value="Name">Student Name</option>
                  <option value="ID">Student ID</option>
                  <option value="Roll">Roll</option>
                </select>
              </div>
              <div className="lg:col-span-2 flex items-end gap-3">
                <div className="flex-1">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Enter Keyword</label>
                  <input
                    type="text"
                    placeholder="Enter Keyword"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                  />
                </div>
                <button
                  onClick={() => alert('Search executed. No left students found matching criteria.')}
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-sm transition-all cursor-pointer h-[38px]"
                >
                  SEARCH
                </button>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-8 text-center border border-slate-200 mt-6">
              <p className="text-xs text-slate-500">No students currently marked as Left / Transferred in this search filter.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Breadcrumb & Submodules Grid matching Reference Picture 2 */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-white flex items-center justify-center font-black shadow-md">
              <Users className="w-6 h-6 text-amber-950" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-400">EduTech Soft / Student Details</div>
              <h1 className="text-xl font-black text-slate-900">Student Details Management</h1>
            </div>
          </div>
          <button
            onClick={() => {
              setNewStudentForm({
                name: '',
                roll: String(students.length + 1),
                studentId: settings.currentSession + String(students.length + 1).padStart(4, '0'),
                className: classes[0] || 'NURSERY (BM-MID)',
                section: 'BANGLA MEDIUM',
                group: 'COMMON',
                session: settings.currentSession,
                fatherName: '',
                motherName: '',
              });
              setIsAddModalOpen(true);
            }}
            className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer self-start sm:self-center"
          >
            <Plus className="w-4 h-4" />
            <span>Add Student</span>
          </button>
        </div>

        {/* 7 Action Sub-module Cards (Matching reference picture 2) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          <div
            onClick={() => {
              const el = document.getElementById('student-search-input');
              if (el) el.focus();
            }}
            className="bg-white hover:bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-blue-400 transition-all cursor-pointer shadow-2xs group flex flex-col items-center text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-xs">Search Student</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Find student by name, roll or ID</p>
          </div>

          <div
            onClick={() => setActiveSubModule('left-students')}
            className="bg-white hover:bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 transition-all cursor-pointer shadow-2xs group flex flex-col items-center text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <User className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-xs">Manage Left Students</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Archive or restore transferred students</p>
          </div>

          <div
            onClick={() => setActiveSubModule('subject-assignment')}
            className="bg-white hover:bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-indigo-400 transition-all cursor-pointer shadow-2xs group flex flex-col items-center text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-xs">Student Subject Assignment</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Assign elective subjects & groups</p>
          </div>

          <div
            onClick={() => setActiveSubModule('id-cards')}
            className="bg-white hover:bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-cyan-400 transition-all cursor-pointer shadow-2xs group flex flex-col items-center text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-cyan-100 text-cyan-700 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-xs">ID Card Management</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Print ID cards & barcodes</p>
          </div>

          <div
            onClick={() => setActiveSubModule('quick-update')}
            className="bg-white hover:bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-amber-400 transition-all cursor-pointer shadow-2xs group flex flex-col items-center text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <Edit className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-xs">Quick Student Info Update</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Batch update phone & parent names</p>
          </div>

          <div
            onClick={() => setActiveSubModule('passwords')}
            className="bg-white hover:bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-rose-400 transition-all cursor-pointer shadow-2xs group flex flex-col items-center text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-xs">Student Password Generation</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Portal access credentials</p>
          </div>

          <div
            onClick={() => setActiveSubModule('birthdays')}
            className="bg-white hover:bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-yellow-400 transition-all cursor-pointer shadow-2xs group flex flex-col items-center text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-yellow-100 text-yellow-700 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-xs">Student's Birthday</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Upcoming student birthdays</p>
          </div>
        </div>
      </div>

      {/* Header and Controls */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Students Directory ({filtered.length})</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage students, profiles and result records.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Box */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              id="student-search-input"
              type="text"
              placeholder="Search students..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>
          {/* Class Filter */}
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 font-semibold text-slate-700 cursor-pointer"
          >
            <option value="ALL">All Classes ({students.length})</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {/* Section / Medium Filter */}
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 font-semibold text-slate-700 cursor-pointer"
          >
            <option value="ALL">All Sections (BM / EV)</option>
            <option value="BANGLA MEDIUM">Bangla Medium (BM)</option>
            <option value="ENGLISH VERSION">English Version (EV)</option>
          </select>
          <button
            onClick={() => {
              setNewStudentForm({
                name: '',
                roll: String(students.length + 1),
                studentId: settings.currentSession + String(students.length + 1).padStart(4, '0'),
                className: classes[0] || 'NURSERY (BM-MID)',
                section: 'BANGLA MEDIUM',
                group: 'COMMON',
                session: settings.currentSession,
                fatherName: '',
                motherName: '',
              });
              setIsAddModalOpen(true);
            }}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Student List Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100/90 text-slate-700 font-bold border-b border-slate-300">
              <tr>
                <th className="py-3 px-3 w-14 text-center">Photo</th>
                <th className="py-3 px-3 w-16 text-center">Roll</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-3">Student ID</th>
                <th className="py-3 px-3">Class</th>
                <th className="py-3 px-3">Section / Group</th>
                <th className="py-3 px-3">Parents</th>
                <th className="py-3 px-3 text-center">Result</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400 font-medium">
                    No students found matching your search. Try adjusting the filters or search query.
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-blue-50/40 transition-colors group cursor-pointer"
                    onClick={() => handleOpenStudentEditor(s, 'profile')}
                  >
                    {/* Photo */}
                    <td className="py-2.5 px-3 text-center">
                      <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-300 mx-auto overflow-hidden flex items-center justify-center">
                        {s.photoUrl ? (
                          <img src={s.photoUrl} alt={s.name} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                    </td>
                    {/* Roll */}
                    <td className="py-2.5 px-3 text-center font-bold text-blue-700 text-sm">
                      {s.roll}
                    </td>
                    {/* Name */}
                    <td className="py-2.5 px-4 font-bold text-slate-900 group-hover:text-blue-700">
                      <div className="flex items-center gap-1.5">
                        <span>{s.name}</span>
                        <Edit className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-blue-600 transition-opacity" />
                      </div>
                      <div className="text-[10px] text-slate-400 font-normal">
                        Session: {s.session}
                      </div>
                    </td>
                    {/* Student ID */}
                    <td className="py-2.5 px-3 font-semibold text-slate-700">
                      {s.studentId}
                    </td>
                    {/* Class */}
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {s.className}
                    </td>
                    {/* Section / Group */}
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-blue-900">{s.section || 'BANGLA MEDIUM'}</div>
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase mt-0.5 ${
                        (s.group || 'COMMON') === 'SCIENCE' ? 'bg-indigo-100 text-indigo-800' :
                        (s.group || 'COMMON') === 'BUSINESS STUDIES' ? 'bg-amber-100 text-amber-800' :
                        (s.group || 'COMMON') === 'HUMANITIES' ? 'bg-rose-100 text-rose-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {s.group || 'COMMON'}
                      </span>
                    </td>
                    {/* Father & Mother */}
                    <td className="py-2.5 px-3 text-slate-700">
                      <div><span className="text-[10px] text-slate-400">F:</span> {s.fatherName}</div>
                      <div><span className="text-[10px] text-slate-400">M:</span> {s.motherName || '-'}</div>
                    </td>
                    {/* Results Count & Quick Result Card Edit */}
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenStudentEditor(s, 'marks');
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center gap-1 mx-auto transition-colors"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Edit Marks</span>
                      </button>
                    </td>
                    {/* Actions */}
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => onViewResultCard(s.id)}
                          title="View Result Card"
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenStudentEditor(s, 'profile')}
                          title="Edit Profile"
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`${s.name}- Are you sure?`)) {
                              onDeleteStudent(s.id);
                            }
                          }}
                          title="Delete Student"
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Controls */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 px-5 py-3 flex items-center justify-between text-xs">
        <div className="text-slate-500 font-medium">
          Showing {filtered.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length} students
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-40 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Previous
          </button>
          <span className="px-3 py-1.5 font-bold text-slate-700">
            Page {currentPage} of {totalPages || 1}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages || totalPages === 0}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-40 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>

      {/* UNIFIED STUDENT PROFILE & RESULT CARD EDITOR MODAL */}
      {activeStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-2 sm:p-6 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 my-4 animate-scale-in">
            {/* Modal Header - Sticky */}
            <div className="sticky top-0 bg-white/95 backdrop-blur-md z-20 flex items-center justify-between pb-4 border-b border-slate-200 -mx-6 -mt-6 p-6 shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg overflow-hidden border border-blue-200 shadow-sm">
                  {activeStudent.photoUrl ? (
                    <img src={activeStudent.photoUrl} alt={activeStudent.name} className="w-full h-full object-cover" />
                  ) : (
                    activeStudent.roll || 'stu'
                  )}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <span>{activeStudent.name}</span>
                    {activeStudent.roll && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                        Roll: {activeStudent.roll}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500">
                    ID: {activeStudent.studentId || 'N/A'} | Class: {activeStudent.className} ({activeStudent.section})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveStudent(null)}
                className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Success Toast inside modal */}
            {saveSuccessMsg && (
              <div className="mt-3 p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}

            {/* Modal Navigation Tabs */}
            <div className="flex border-b border-slate-200 mt-4 gap-2">
              <button
                type="button"
                onClick={() => setActiveModalTab('profile')}
                className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  activeModalTab === 'profile'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <User className="w-4 h-4" />
                <span>Profile (Profile)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModalTab('marks')}
                className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  activeModalTab === 'marks'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Calculator className="w-4 h-4" />
                <span>Marks & Result Card</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModalTab('history')}
                className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  activeModalTab === 'history'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <History className="w-4 h-4" />
                <span>History</span>
              </button>
            </div>

            {/* TAB 1: Profile Information Edit */}
            {activeModalTab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Name: *
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.name || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Roll No:
                    </label>
                    <input
                      type="text"
                      value={profileForm.roll || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, roll: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold text-blue-700"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Student ID:
                    </label>
                    <input
                      type="text"
                      value={profileForm.studentId || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, studentId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Class:
                    </label>
                    <select
                      value={profileForm.className || 'NURSERY (BM-MID)'}
                      onChange={(e) => setProfileForm({ ...profileForm, className: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <optgroup label="Pre-Primary (Pre-Play, Play, Nursery, KG)">
                        <option value="PRE-PLAY (BM-MOR)">PRE-PLAY (BM-MOR)</option>
                        <option value="PRE-PLAY (BM-MID)">PRE-PLAY (BM-MID)</option>
                        <option value="PRE-PLAY (EV-MOR)">PRE-PLAY (EV-MOR)</option>
                        <option value="PRE-PLAY (EV-MID)">PRE-PLAY (EV-MID)</option>
                        <option value="PLAY (BM-MOR)">PLAY (BM-MOR)</option>
                        <option value="PLAY (BM-MID)">PLAY (BM-MID)</option>
                        <option value="PLAY (EV-MOR)">PLAY (EV-MOR)</option>
                        <option value="PLAY (EV-MID)">PLAY (EV-MID)</option>
                        <option value="NURSERY (BM-MOR)">NURSERY (BM-MOR)</option>
                        <option value="NURSERY (BM-MID)">NURSERY (BM-MID)</option>
                        <option value="NURSERY (EV-MOR)">NURSERY (EV-MOR)</option>
                        <option value="NURSERY (EV-MID)">NURSERY (EV-MID)</option>
                        <option value="KG (BM-MOR)">KG (BM-MOR)</option>
                        <option value="KG (BM-MID)">KG (BM-MID)</option>
                        <option value="KG (EV-MOR)">KG (EV-MOR)</option>
                        <option value="KG (EV-MID)">KG (EV-MID)</option>
                      </optgroup>
                      <optgroup label="School Classes (1 to 10)">
                        <option value="ONE (BM-MOR)">ONE (BM-MOR)</option>
                        <option value="ONE (EV-MOR)">ONE (EV-MOR)</option>
                        <option value="TWO (BM-MOR)">TWO (BM-MOR)</option>
                        <option value="TWO (EV-MOR)">TWO (EV-MOR)</option>
                        <option value="CLASS 1">CLASS 1</option>
                        <option value="CLASS 2">CLASS 2</option>
                        <option value="CLASS 3">CLASS 3</option>
                        <option value="CLASS 4">CLASS 4</option>
                        <option value="CLASS 5">CLASS 5</option>
                        <option value="CLASS 6">CLASS 6</option>
                        <option value="CLASS 7">CLASS 7</option>
                        <option value="CLASS 8">CLASS 8</option>
                        <option value="CLASS 9">CLASS 9</option>
                        <option value="CLASS 10">CLASS 10</option>
                      </optgroup>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Section / Medium:
                    </label>
                    <select
                      value={profileForm.section || 'BANGLA MEDIUM'}
                      onChange={(e) => setProfileForm({ ...profileForm, section: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="BANGLA MEDIUM">BANGLA MEDIUM</option>
                      <option value="ENGLISH VERSION">ENGLISH VERSION</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Group:
                    </label>
                    <select
                      value={getNormalizedGroup(profileForm.group)}
                      onChange={(e) => setProfileForm({ ...profileForm, group: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold text-slate-800"
                    >
                      <option value="COMMON">COMMON</option>
                      <option value="SCIENCE">SCIENCE</option>
                      <option value="BUSINESS STUDIES">BUSINESS STUDIES</option>
                      <option value="HUMANITIES">HUMANITIES</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Father's Name:
                    </label>
                    <input
                      type="text"
                      value={profileForm.fatherName || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, fatherName: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Mother's Name:
                    </label>
                    <input
                      type="text"
                      value={profileForm.motherName || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, motherName: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Student Photo:
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setProfileForm({ ...profileForm, photoUrl: reader.result as string });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  {profileForm.photoUrl && (
                    <div className="mt-2">
                      <img src={profileForm.photoUrl} alt="Preview" className="w-20 h-20 object-cover rounded-lg" />
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setActiveModalTab('marks')}
                    className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1"
                  >
                    <span>Next: Marks</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Profile</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: Result Card & Marks Edit Right Inside Modal */}
            {activeModalTab === 'marks' && (
              <div className="mt-4 space-y-4">
                {/* Term Selector and Shortcut Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">Exam Term:</span>
                    <select
                      value={modalTerm}
                      onChange={(e) => setModalTerm(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-800"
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
                  {modalComputed && (
                    <div className="flex items-center gap-4 text-xs font-bold">
                      <div className="text-slate-700">
                        Total Marks: <span className="text-blue-700">{modalComputed.totalObtained}</span> / {modalComputed.totalMarksPossible}
                      </div>
                      <div className="text-indigo-700">
                        CGPA: <span>{modalComputed.cgpa.toFixed(2)}</span> [{modalComputed.letterGrade}]
                      </div>
                    </div>
                  )}
                  {onNavigateToMarksEntry && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStudent(null);
                        onNavigateToMarksEntry(activeStudent.id);
                      }}
                      className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Full Marks Entry</span>
                    </button>
                  )}
                </div>

                {/* Marks Edit Table - NO POINTS */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-bold">
                      <tr>
                        <th className="py-2.5 px-3">Subject (Total)</th>
                        {isClassNine(activeStudent?.className) ? (
                          <>
                            <th className="py-2.5 px-3 w-16 text-center">CQ</th>
                            <th className="py-2.5 px-3 w-16 text-center">MCQ</th>
                            <th className="py-2.5 px-3 w-20 text-center">Prac./Oral</th>
                          </>
                        ) : (
                          <>
                            <th className="py-2.5 px-3 w-20 text-center">WRITTEN</th>
                            {settings.calculationRules.enableOral && (
                              <th className="py-2.5 px-3 w-20 text-center">{isActiveV2 ? 'Prac./Oral' : 'ORAL'}</th>
                            )}
                          </>
                        )}
                        <th className="py-2.5 px-3 w-16 text-center bg-slate-50">Total</th>
                        <th className="py-2.5 px-3 w-20 text-center bg-blue-50/50">
                          Total ({settings.calculationRules.writtenOralWeight}%)
                        </th>
                        {settings.calculationRules.enableCt && (
                          <th className="py-2.5 px-3 w-20 text-center bg-indigo-50/50">
                            CT ({settings.calculationRules.ctWeight}%)
                          </th>
                        )}
                        <th className="py-2.5 px-3 w-20 text-center bg-emerald-50/50 font-bold">
                          Total Obt.
                        </th>
                        <th className="py-2.5 px-3 w-16 text-center">Grade</th>
                        <th className="py-2.5 px-3 w-16 text-center">GP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {activeStudentSubjects.map((sub) => {
                        const isNine = isClassNine(activeStudent?.className);
                        const entry = modalMarks[sub.id] || { written: null, oral: null, ct: null, cq: null, mcq: null, pracOral: null };
                        const computed = computeSubjectMark(sub, entry, settings, 0, activeStudent?.className);
                        const hasRawInput = isNine
                          ? (entry.cq !== null || entry.mcq !== null || entry.pracOral !== null)
                          : ((sub.hasWritten !== false && entry.written !== null) || (sub.hasOral && entry.oral !== null));
                        const maxCtMarks = Math.round((sub.totalMarks * settings.calculationRules.ctWeight) / 100);
                        return (
                          <tr key={sub.id} className="hover:bg-slate-50">
                            <td className="py-2 px-3 font-semibold text-slate-800">
                              {sub.name} ({sub.totalMarks})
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
                                    value={entry.cq !== undefined && entry.cq !== null ? entry.cq : ''}
                                    onChange={(e) => handleModalMarkChange(sub.id, 'cq', e.target.value)}
                                    className="w-16 px-2 py-1 text-center font-bold border border-slate-300 rounded bg-white"
                                  />
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    max={sub.totalMarks}
                                    step="1"
                                    placeholder="0"
                                    value={entry.mcq !== undefined && entry.mcq !== null ? entry.mcq : ''}
                                    onChange={(e) => handleModalMarkChange(sub.id, 'mcq', e.target.value)}
                                    className="w-16 px-2 py-1 text-center font-bold border border-slate-300 rounded bg-white"
                                  />
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    max={sub.totalMarks}
                                    step="1"
                                    placeholder="0"
                                    value={entry.pracOral !== undefined && entry.pracOral !== null ? entry.pracOral : ''}
                                    onChange={(e) => handleModalMarkChange(sub.id, 'pracOral', e.target.value)}
                                    className="w-16 px-2 py-1 text-center font-bold border border-slate-300 rounded bg-white"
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
                                      value={entry.written !== null ? entry.written : ''}
                                      onChange={(e) => handleModalMarkChange(sub.id, 'written', e.target.value)}
                                      className="w-16 px-2 py-1 text-center font-bold border border-slate-300 rounded bg-white"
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
                                        value={entry.oral !== null ? entry.oral : ''}
                                        onChange={(e) => handleModalMarkChange(sub.id, 'oral', e.target.value)}
                                        className="w-16 px-2 py-1 text-center font-bold border border-slate-300 rounded bg-white"
                                      />
                                    ) : (
                                      <span className="text-slate-400 font-bold">-</span>
                                    )}
                                  </td>
                                )}
                              </>
                            )}
                            {/* Raw Total - NO POINT */}
                            <td className="py-2 px-3 text-center font-bold text-slate-800 bg-slate-50">
                              {hasRawInput ? computed.totalRaw : '-'}
                            </td>
                            {/* Weighted Total - NO POINT */}
                            <td className="py-2 px-3 text-center font-semibold text-blue-900 bg-blue-50/30">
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
                                    value={entry.ct !== null ? entry.ct : ''}
                                    onChange={(e) => handleModalMarkChange(sub.id, 'ct', e.target.value)}
                                    className="w-16 px-2 py-1 text-center font-bold border border-slate-300 rounded bg-white"
                                  />
                                ) : (
                                  <span className="text-slate-400 font-bold">-</span>
                                )}
                              </td>
                            )}
                            {/* Total Obtained - NO POINT */}
                            <td className="py-2 px-3 text-center font-extrabold text-blue-900 bg-emerald-50/40">
                              {computed.totalObtained}
                            </td>
                            {/* Grade */}
                            <td className="py-2 px-3 text-center font-bold">
                              <span className="px-1.5 py-0.5 rounded text-[11px] bg-slate-100">
                                {computed.letterGrade}
                              </span>
                            </td>
                            {/* GP */}
                            <td className="py-2 px-3 text-center font-bold text-slate-800">
                              {computed.gradePoint.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Attendance & Comments in Modal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Comments:
                    </label>
                    <input
                      type="text"
                      value={modalComments}
                      onChange={(e) => setModalComments(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">School Days:</label>
                      <input
                        type="number"
                        value={modalAttendance.schoolDays}
                        onChange={(e) =>
                          setModalAttendance({
                            ...modalAttendance,
                            schoolDays: Number(e.target.value),
                            absent: Math.max(0, Number(e.target.value) - modalAttendance.present),
                          })
                        }
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Present:</label>
                      <input
                        type="number"
                        value={modalAttendance.present}
                        onChange={(e) =>
                          setModalAttendance({
                            ...modalAttendance,
                            present: Number(e.target.value),
                            absent: Math.max(0, modalAttendance.schoolDays - Number(e.target.value)),
                          })
                        }
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white font-bold text-emerald-700"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">{isActiveV2 ? 'Conduct & Behaviour:' : 'Behaviour:'}</label>
                      <select
                        value={modalAttendance.behaviour}
                        onChange={(e) =>
                          setModalAttendance({ ...modalAttendance, behaviour: e.target.value })
                        }
                        className="w-full px-1 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold"
                      >
                        <option value="Keep it up">Keep it up</option>
                        <option value="Excellent">Excellent</option>
                        <option value="Good">Good</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Bar */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStudent(null);
                      onViewResultCard(activeStudent.id);
                    }}
                    className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>View Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveResultCard}
                    className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Marks</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: Past History */}
            {activeModalTab === 'history' && (
              <div className="mt-4 space-y-3">
                {(() => {
                  const studentExams = results.filter((r) => r.studentId === activeStudent.id);
                  if (studentExams.length === 0) {
                    return (
                      <div className="py-8 text-center text-slate-400 text-xs">
                        No previous exam history found.
                      </div>
                    );
                  }
                  return (
                    <div className="space-y-3">
                      {studentExams.map((exam) => {
                        const comp = computeFullExamResult(activeStudent, exam, activeStudentSubjects, settings);
                        return (
                          <div
                            key={exam.id}
                            className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between hover:bg-slate-100/80 transition-colors"
                          >
                            <div>
                              <span className="font-bold text-slate-800 text-xs block">
                                {exam.term}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                Last Updated: {new Date(exam.updatedAt).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 text-right">
                              <div>
                                <div className="text-xs font-bold text-slate-900">
                                  Marks: {comp.totalObtained} / {comp.totalMarksPossible}
                                </div>
                                <div className="text-[11px] text-indigo-700 font-bold">
                                  CGPA: {comp.cgpa.toFixed(2)} [{comp.letterGrade}]
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  setActiveStudent(null);
                                  onViewResultCard(activeStudent.id);
                                }}
                                className="px-3 py-1 bg-white border border-slate-300 hover:border-blue-600 text-blue-700 rounded-lg text-xs font-semibold cursor-pointer"
                              >
                                View
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add New Student Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 my-8">
            <h3 className="text-base font-bold text-slate-900 mb-4">Add New Student</h3>
            <form onSubmit={handleSaveNewStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Name: *
                  </label>
                  <input
                    type="text"
                    required
                    value={newStudentForm.name || ''}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, name: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-semibold"
                    placeholder="e.g. ZARIYAT AMAYRAH SHRISH"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Roll No:
                  </label>
                  <input
                    type="text"
                    value={newStudentForm.roll || ''}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, roll: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-semibold"
                    placeholder="25100025"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Student ID:
                  </label>
                  <input
                    type="text"
                    value={newStudentForm.studentId || ''}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, studentId: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                    placeholder="25100025"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Class:
                  </label>
                  <select
                    value={newStudentForm.className || 'NURSERY (BM-MID)'}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, className: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                  >
                    <optgroup label="Pre-Primary (Pre-Play, Play, Nursery, KG)">
                      <option value="PRE-PLAY (BM-MOR)">PRE-PLAY (BM-MOR)</option>
                      <option value="PRE-PLAY (BM-MID)">PRE-PLAY (BM-MID)</option>
                      <option value="PRE-PLAY (EV-MOR)">PRE-PLAY (EV-MOR)</option>
                      <option value="PRE-PLAY (EV-MID)">PRE-PLAY (EV-MID)</option>
                      <option value="PLAY (BM-MOR)">PLAY (BM-MOR)</option>
                      <option value="PLAY (BM-MID)">PLAY (BM-MID)</option>
                      <option value="PLAY (EV-MOR)">PLAY (EV-MOR)</option>
                      <option value="PLAY (EV-MID)">PLAY (EV-MID)</option>
                      <option value="NURSERY (BM-MOR)">NURSERY (BM-MOR)</option>
                      <option value="NURSERY (BM-MID)">NURSERY (BM-MID)</option>
                      <option value="NURSERY (EV-MOR)">NURSERY (EV-MOR)</option>
                      <option value="NURSERY (EV-MID)">NURSERY (EV-MID)</option>
                      <option value="KG (BM-MOR)">KG (BM-MOR)</option>
                      <option value="KG (BM-MID)">KG (BM-MID)</option>
                      <option value="KG (EV-MOR)">KG (EV-MOR)</option>
                      <option value="KG (EV-MID)">KG (EV-MID)</option>
                    </optgroup>
                    <optgroup label="School Classes (1 to 10)">
                      <option value="ONE (BM-MOR)">ONE (BM-MOR)</option>
                      <option value="ONE (EV-MOR)">ONE (EV-MOR)</option>
                      <option value="TWO (BM-MOR)">TWO (BM-MOR)</option>
                      <option value="TWO (EV-MOR)">TWO (EV-MOR)</option>
                      <option value="CLASS 1">CLASS 1</option>
                      <option value="CLASS 2">CLASS 2</option>
                      <option value="CLASS 3">CLASS 3</option>
                      <option value="CLASS 4">CLASS 4</option>
                      <option value="CLASS 5">CLASS 5</option>
                      <option value="CLASS 6">CLASS 6</option>
                      <option value="CLASS 7">CLASS 7</option>
                      <option value="CLASS 8">CLASS 8</option>
                      <option value="CLASS 9">CLASS 9</option>
                      <option value="CLASS 10">CLASS 10</option>
                    </optgroup>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Section / Medium:
                  </label>
                  <select
                    value={newStudentForm.section || 'BANGLA MEDIUM'}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, section: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="BANGLA MEDIUM">BANGLA MEDIUM</option>
                    <option value="ENGLISH VERSION">ENGLISH VERSION</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Group:
                  </label>
                  <select
                    value={newStudentForm.group || 'COMMON'}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, group: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold text-slate-800"
                  >
                    <option value="COMMON">COMMON</option>
                    <option value="SCIENCE">SCIENCE</option>
                    <option value="BUSINESS STUDIES">BUSINESS STUDIES</option>
                    <option value="HUMANITIES">HUMANITIES</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Father's Name:
                  </label>
                  <input
                    type="text"
                    value={newStudentForm.fatherName || ''}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, fatherName: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                    placeholder="ABDULLA AL ZUBAYAR"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Mother's Name:
                  </label>
                  <input
                    type="text"
                    value={newStudentForm.motherName || ''}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, motherName: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                    placeholder="SADIYA JANNAT"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
