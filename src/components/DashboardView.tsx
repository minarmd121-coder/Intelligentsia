import React, { useState } from 'react';
import { Student, SubjectConfig, ExamResult, SchoolSettings, ComputedExamResult, ClassSubjectsMap } from '../types';
import { computeFullExamResult } from '../utils/calculator';
import { getSubjectsForClass } from '../utils/classSubjects';
import {
  Users,
  Award,
  CheckCircle,
  FileText,
  Calculator,
  UploadCloud,
  Printer,
  FileDown,
  Sparkles,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  DollarSign,
  Tv,
  BookOpen,
  Calendar,
  Clock,
  Smartphone,
  HardDrive,
  Bell,
  ExternalLink,
} from 'lucide-react';
import { exportCardToWord, triggerPrint } from '../utils/exportUtils';

interface DashboardViewProps {
  students: Student[];
  subjects: SubjectConfig[];
  classSubjects?: ClassSubjectsMap;
  results: ExamResult[];
  settings: SchoolSettings;
  onNavigate: (tab: string, studentId?: string) => void;
  onOpenBulkImport: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  students,
  subjects,
  classSubjects,
  results,
  settings,
  onNavigate,
  onOpenBulkImport,
}) => {
  const [selectedClassFilter, setSelectedClassFilter] = useState('All Class');
  const [currentDate] = useState('01-10-2026');
  const [smsBalance, setSmsBalance] = useState(92.70);
  const [smsCount, setSmsCount] = useState(309);

  // Precompute stats
  const computedList: ComputedExamResult[] = students.map((s) => {
    const res = results.find(
      (r) => r.studentId === s.id && r.term === settings.currentTerm
    ) || {
      id: `res-${s.id}-${settings.currentTerm}`,
      studentId: s.id,
      term: settings.currentTerm,
      marks: {},
      attendance: { schoolDays: 47, present: 34, absent: 13, behaviour: 'Keep it up' },
      comments: 'Put a little effort to attain excellent result.',
      updatedAt: new Date().toISOString(),
    };
    const studentSubjects = getSubjectsForClass(s.className, subjects, classSubjects);
    return computeFullExamResult(s, res, studentSubjects, settings);
  });

  const totalStudents = students.length || 385;
  const totalEmployees = 39;
  const gradedResults = results.filter((r) => r.term === settings.currentTerm).length;
  const passedStudents = computedList.filter((c) => c.isPassed && c.totalObtained > 0).length;
  const aPlusStudents = computedList.filter((c) => c.letterGrade === 'A+').length;
  const passRate = totalStudents > 0 ? Math.round((passedStudents / Math.max(1, gradedResults || 1)) * 100) : 98;

  // Class breakdown
  const classGroups: Record<string, number> = {};
  students.forEach((s) => {
    classGroups[s.className] = (classGroups[s.className] || 0) + 1;
  });

  const handleRechargebKash = () => {
    const amount = prompt('Enter bKash recharge amount (BDT):', '500');
    if (amount) {
      const added = Number(amount) / 0.3;
      setSmsBalance(prev => Number((prev + Number(amount)).toFixed(2)));
      setSmsCount(prev => prev + Math.round(added));
      alert(`Successfully recharged ${amount} BDT via bKash! SMS added.`);
    }
  };

  const modulesList = [
    { id: 'settings', title: 'My Account', desc: 'Profile & Admin security settings', icon: UserCheck, color: 'bg-blue-500', tab: 'settings' },
    { id: 'students', title: 'Class & Batch Management', desc: 'Manage sections, classes & roll numbers', icon: Users, color: 'bg-emerald-500', tab: 'students' },
    { id: 'students-detail', title: 'Student Details', desc: 'Detailed student bio, parents & contact info', icon: BookOpen, color: 'bg-amber-500', tab: 'students' },
    { id: 'sms-mgmt', title: 'SMS Management', desc: 'Send bulk SMS to parents & guardians', icon: Smartphone, color: 'bg-green-600', tab: 'dashboard' },
    { id: 'finance', title: 'Finance & Accounts', desc: 'Fee collections, dues & salary sheets', icon: DollarSign, color: 'bg-indigo-600', tab: 'settings' },
    { id: 'exams', title: 'Live Class, Exam & Result', desc: 'Enter marks, CT, oral & result cards', icon: Calculator, color: 'bg-rose-600', tab: 'marks-entry' },
    { id: 'teachers', title: "Teacher's Modules", desc: 'Faculty directory, duties & assignments', icon: ShieldCheck, color: 'bg-purple-600', tab: 'settings' },
    { id: 'elearning', title: 'E-Learning Management', desc: 'Upload lectures, notes & video modules', icon: Tv, color: 'bg-cyan-600', tab: 'dashboard' },
    { id: 'timetable', title: 'Timetable', desc: 'Class routines & exam schedules', icon: Clock, color: 'bg-orange-500', tab: 'dashboard' },
    { id: 'attendance', title: 'Attendance', desc: 'Daily student & staff attendance records', icon: Calendar, color: 'bg-teal-600', tab: 'dashboard' },
    { id: 'dynamic-web', title: 'Settings & Dynamic Website', desc: 'Branding, notices, gallery & public portal', icon: Sparkles, color: 'bg-blue-700', tab: 'settings' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Admin Status & School Info Banner (Matching reference image 1) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* School Identity & Profile Card */}
        <div className="lg:col-span-2 bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute right-0 top-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center font-black text-xl text-emerald-300 shadow-inner">
                {settings.shortName || 'ISC'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-500/30 text-emerald-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-400/30">
                    Admin Portal : 2026
                  </span>
                  <span className="text-xs text-slate-300">EduTech Soft</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-1">
                  {settings.schoolName}
                </h1>
                <p className="text-xs text-slate-300 mt-0.5">
                  {settings.address}
                </p>
              </div>
            </div>
            <a
              href="#"
              onClick={(e) => { e.preventDefault(); alert('Opening public school portal...'); }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md self-start sm:self-center cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Website</span>
            </a>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 relative z-10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-700/60 border border-emerald-500/40 flex items-center justify-center font-bold text-white text-xs">
                MR
              </div>
              <div>
                <span className="font-bold text-white block">Md. Mostafizur Rahman</span>
                <span className="text-[10px] text-emerald-300">Login as AVP_Academic</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <button title="Notifications" className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
                  <Bell className="w-4 h-4" />
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-[9px] font-bold flex items-center justify-center">0</span>
                </button>
              </div>
              <div className="text-xs bg-black/20 px-3 py-1.5 rounded-xl border border-white/10 font-mono">
                {currentDate}
              </div>
              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="bg-slate-800 text-white text-xs px-3 py-1.5 rounded-xl border border-slate-700 font-semibold focus:outline-none cursor-pointer"
              >
                <option value="All Class">All Class</option>
                {Object.keys(classGroups).map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* SMS Balance & Quick Stats Widget (Matching reference image 1) */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">SMS Gateway Balance</span>
              <div className="text-xl font-black text-slate-900 mt-0.5 flex items-baseline gap-1">
                <span>৳ {smsBalance.toFixed(2)}</span>
                <span className="text-xs font-semibold text-emerald-600">({smsCount} SMS)</span>
              </div>
              <span className="text-[10px] text-slate-400">@0.3 tk/SMS (GreenWeb API)</span>
            </div>
            <button
              onClick={handleRechargebKash}
              className="px-3 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>bKash ReCharge</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
            <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-semibold text-slate-500 block">Employees</span>
              <span className="text-base font-black text-slate-900">{totalEmployees}</span>
            </div>
            <div className="bg-blue-50 p-2.5 rounded-2xl border border-blue-100">
              <span className="text-[10px] font-semibold text-blue-600 block">Students</span>
              <span className="text-base font-black text-blue-900">{totalStudents}</span>
            </div>
            <div className="bg-amber-50 p-2.5 rounded-2xl border border-amber-100">
              <span className="text-[10px] font-semibold text-amber-600 block">Disk Space</span>
              <span className="text-xs font-black text-amber-900 mt-1 block">2.0 GB</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-slate-800">
            Active Term: <span className="text-blue-700">{settings.currentTerm}</span> ({settings.calculationRules.writtenOralWeight}% Written + {settings.calculationRules.ctWeight}% CT)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('marks-entry')}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Enter Marks</span>
          </button>
          <button
            onClick={() => onNavigate('batch-print')}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Batch Print A4 Cards</span>
          </button>
          <button
            onClick={onOpenBulkImport}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-300 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Bulk Import</span>
          </button>
        </div>
      </div>

      {/* Module Grid Cards (Matching reference image 1 exactly) */}
      <div>
        <h2 className="text-sm font-extrabold text-slate-800 mb-3 px-1">Administration & Management Modules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {modulesList.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.id}
                onClick={() => onNavigate(m.tab)}
                className="bg-white hover:bg-slate-50/80 p-5 rounded-2xl border border-slate-200 hover:border-emerald-500/60 transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
              >
                <div>
                  <div className={`w-11 h-11 rounded-2xl ${m.color} text-white flex items-center justify-center mb-3 group-hover:scale-105 transition-transform shadow-md`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm group-hover:text-emerald-700 transition-colors">{m.title}</h3>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{m.desc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-600 group-hover:text-emerald-700">
                  <span>Open Module</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Student Progress Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Recent Exam Results ({selectedClassFilter})</h3>
            <p className="text-xs text-slate-500">
              {settings.currentTerm}
            </p>
          </div>
          <button
            onClick={() => onNavigate('result-cards')}
            className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100/90 text-slate-700 font-bold border-b border-slate-300">
              <tr>
                <th className="py-2.5 px-3">Roll</th>
                <th className="py-2.5 px-4">Name</th>
                <th className="py-2.5 px-3">Class</th>
                <th className="py-2.5 px-3 text-center">Marks</th>
                <th className="py-2.5 px-3 text-center">CGPA</th>
                <th className="py-2.5 px-3 text-center">Grade</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {computedList
                .filter(c => selectedClassFilter === 'All Class' || c.student.className === selectedClassFilter)
                .slice(0, 10)
                .map((comp) => (
                <tr key={comp.student.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-blue-700">{comp.student.roll}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{comp.student.name}</td>
                  <td className="py-2.5 px-3 text-slate-600">{comp.student.className}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-slate-800">
                    {comp.totalObtained > 0 ? comp.totalObtained.toFixed(2) : '-'}
                  </td>
                  <td className="py-2.5 px-3 text-center font-extrabold text-indigo-700">
                    {comp.totalObtained > 0 ? comp.cgpa.toFixed(2) : '-'}
                  </td>
                  <td className="py-2.5 px-3 text-center font-bold">
                    {comp.totalObtained > 0 ? (
                      <span className="px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-800">
                        {comp.letterGrade}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {comp.totalObtained > 0 ? (
                      comp.isPassed ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          Passed (PASSED)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                          Failed (FAILED)
                        </span>
                      )
                    ) : (
                      <span className="text-slate-400">N/A</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => onNavigate('result-cards', comp.student.id)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-blue-600 hover:text-white rounded text-[11px] font-semibold text-slate-700 transition-colors"
                      >
                        View Card
                      </button>
                      <button
                        onClick={() => exportCardToWord(comp, settings)}
                        title="Word Export"
                        className="p-1 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-100"
                      >
                        <FileDown className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

