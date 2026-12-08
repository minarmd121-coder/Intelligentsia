import React, { useState } from 'react';
import { ComputedExamResult, SchoolSettings } from '../types';
import { getGradeComment } from '../utils/calculator';
import { isClassResultCardV2, isMeritHiddenClass, isClassNine } from '../utils/classSubjects';
import { User, Edit2, Check, X } from 'lucide-react';

interface ResultCardProps {
  computed: ComputedExamResult;
  settings: SchoolSettings;
  isPrintMode?: boolean;
  onUpdateSettings?: (settings: SchoolSettings) => void;
}

// Authentic Official School Crest SVG
const SchoolCrest: React.FC<{ className?: string }> = ({ className = 'w-24 h-24' }) => (
  <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Outer gold-trimmed circle */}
    <circle cx="60" cy="60" r="57" fill="#1e3a8a" stroke="#d97706" strokeWidth="3" />
    <circle cx="60" cy="60" r="52" fill="#ffffff" stroke="#b45309" strokeWidth="1.2" strokeDasharray="3 2" />
    <circle cx="60" cy="60" r="48" fill="#f8fafc" />
    
    {/* Laurel wreath leaves on left and right */}
    <g fill="#d97706" opacity="0.95">
      <path d="M 28 68 C 24 54 27 42 35 32 C 33 42 34 50 39 58 Z" />
      <path d="M 32 80 C 26 72 26 60 30 50 C 31 58 35 66 41 72 Z" />
      <path d="M 92 68 C 96 54 93 42 85 32 C 87 42 86 50 81 58 Z" />
      <path d="M 88 80 C 94 72 94 60 90 50 C 89 58 85 66 79 72 Z" />
    </g>

    {/* Central Heraldic Shield */}
    <path
      d="M 38 36 L 82 36 C 82 36 84 66 60 82 C 36 66 38 36 38 36 Z"
      fill="#1e293b"
      stroke="#b45309"
      strokeWidth="2.5"
    />
    
    {/* Inner Shield */}
    <path
      d="M 42 40 L 78 40 C 78 40 79 63 60 77 C 41 63 42 40 42 40 Z"
      fill="#1e3a8a"
    />

    {/* Open Book of Knowledge */}
    <path
      d="M 47 54 C 53 50 58 52 60 55 C 62 52 67 50 73 54 L 73 66 C 67 62 62 64 60 67 C 58 64 53 62 47 66 Z"
      fill="#fef08a"
      stroke="#ca8a04"
      strokeWidth="1.2"
    />
    <line x1="60" y1="55" x2="60" y2="67" stroke="#ca8a04" strokeWidth="1.2" />

    {/* Torch / Flame of Light */}
    <path d="M 60 41 L 60 49" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M 54 44 L 57 49" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M 66 44 L 63 49" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="60" cy="41" r="3" fill="#f59e0b" />

    {/* Circular text banner at top */}
    <path id="crestTextPathTop" d="M 22 60 A 38 38 0 0 1 98 60" fill="none" />
    <text className="text-[7.5px] font-black uppercase tracking-widest" fill="#1e3a8a">
      <textPath href="#crestTextPathTop" startOffset="50%" textAnchor="middle">
        INTELLIGENTSIA
      </textPath>
    </text>

    {/* Ribbon banner at bottom */}
    <path
      d="M 30 90 L 40 85 L 60 88 L 80 85 L 90 90 L 85 97 L 60 93 L 35 97 Z"
      fill="#b45309"
      stroke="#78350f"
      strokeWidth="1.2"
    />
    <text x="60" y="93" textAnchor="middle" fill="#ffffff" className="text-[6.5px] font-black tracking-wider">
      ESTD. 2012
    </text>
  </svg>
);

export const ResultCard: React.FC<ResultCardProps> = ({
  computed,
  settings,
  isPrintMode = false,
  onUpdateSettings,
}) => {
  const {
    student,
    computedSubjects,
    totalMarksPossible,
    totalWritten,
    totalOral,
    totalRaw,
    totalWeighted,
    totalCt,
    totalObtained,
    cgpa,
    letterGrade,
    sectionMerit,
    classMerit,
    failedCount,
    result,
  } = computed;

  // Normalized Section: strictly "BANGLA MEDIUM" or "ENGLISH VERSION"
  const rawSection = (student.section || '').toUpperCase().trim();
  const displaySection = rawSection.includes('EV') || rawSection.includes('ENGLISH')
    ? 'ENGLISH VERSION'
    : 'BANGLA MEDIUM';

  // Normalized Group: "COMMON", "SCIENCE", "BUSINESS STUDIES", "HUMANITIES"
  const rawGroup = (student.group || '').toUpperCase().trim();
  let displayGroup = 'COMMON';
  if (!rawGroup || rawGroup === 'COMMON' || rawGroup.includes('COMMON')) {
    displayGroup = 'COMMON';
  } else if (rawGroup.includes('SCIENCE') || rawGroup === 'SCI') {
    displayGroup = 'SCIENCE';
  } else if (rawGroup.includes('HUMANITIES') || rawGroup.includes('ART') || rawGroup === 'HUM') {
    displayGroup = 'HUMANITIES';
  } else if (rawGroup.includes('BUSINESS') || rawGroup.includes('COMMERCE') || rawGroup === 'BS') {
    displayGroup = 'BUSINESS STUDIES';
  } else {
    displayGroup = 'COMMON';
  }

  // Check if class name is Nursery (NURSERY BM-MID, NURSERY BM-MOR, NURSERY EV-MID, NURSERY EV-MOR)
  const isNurseryClass = (() => {
    const cls = (student.className || '').toUpperCase();
    return cls.includes('NURSERY');
  })();

  // Class 1+ customized result card layout (keeps Play, Nursery, KG untouched)
  const isV2Card = isClassResultCardV2(student.className);
  const isNine = isClassNine(student.className);

  // Inline header percentage editing
  const [editingWeight, setEditingWeight] = useState<'written' | 'ct' | null>(null);
  const [tempWeight, setTempWeight] = useState<string>('');

  const handleStartEdit = (type: 'written' | 'ct') => {
    if (isPrintMode || !onUpdateSettings) return;
    setEditingWeight(type);
    setTempWeight(
      type === 'written'
        ? String(settings.calculationRules.writtenOralWeight)
        : String(settings.calculationRules.ctWeight)
    );
  };

  const handleSaveWeight = () => {
    if (!onUpdateSettings) return;
    const val = Math.max(0, Math.min(100, Number(tempWeight) || 0));
    if (editingWeight === 'written') {
      onUpdateSettings({
        ...settings,
        calculationRules: {
          ...settings.calculationRules,
          writtenOralWeight: val,
        },
      });
    } else if (editingWeight === 'ct') {
      onUpdateSettings({
        ...settings,
        calculationRules: {
          ...settings.calculationRules,
          ctWeight: val,
          enableCt: val > 0,
        },
      });
    }
    setEditingWeight(null);
  };

  const gradingSystem = [
    { range: '80 - 100%', grade: 'A+', gpa: '5.00' },
    { range: '70 - 79%', grade: 'A', gpa: '4.00' },
    { range: '60 - 69%', grade: 'A-', gpa: '3.50' },
    { range: '50 - 59%', grade: 'B', gpa: '3.00' },
    { range: '40 - 49%', grade: 'C', gpa: '2.00' },
    { range: '33 - 39%', grade: 'D', gpa: '1.00' },
    { range: '0 - 32%', grade: 'F', gpa: '0.00' },
  ];

  return (
    <div
      className={`bg-white text-slate-900 border border-slate-500 p-3.5 mx-auto font-sans leading-tight shadow-sm select-none result-card-single-page flex flex-col justify-between ${
        isPrintMode ? 'w-full max-w-[198mm] border-slate-700 min-h-[275mm] max-h-[282mm]' : 'max-w-[850px] my-3 rounded-sm min-h-[960px]'
      }`}
      style={{
        boxSizing: 'border-box',
      }}
    >
      {/* Top Body (Header, Student Profile, Marks Table, Analysis Table, Attendance) */}
      <div className="flex-initial">
        {/* Top Header Section */}
        <div className="flex flex-row items-start justify-between gap-2 mb-2 pb-1.5 border-b border-slate-300">
          {/* Left: Student Photo Box */}
          <div className="w-[88px] sm:w-[94px] flex-shrink-0 flex flex-col items-center justify-start pt-0.5">
            <div className="w-[86px] h-[108px] sm:w-[90px] sm:h-[112px] border-2 border-slate-600 bg-slate-50 flex items-center justify-center overflow-hidden relative shadow-xs">
              {student.photoUrl ? (
                <img
                  src={student.photoUrl}
                  alt={student.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 p-1 text-center">
                  <User className="w-9 h-9 mb-1 opacity-60" />
                  <span className="text-[10px] uppercase tracking-wider font-bold">Photo</span>
                </div>
              )}
            </div>
          </div>

          {/* Center: School Branding & Title */}
          <div className="flex-1 flex flex-col items-center text-center justify-center pt-0 px-1 min-w-0">
            {/* School Logo / Crest - Large & Prominent */}
            <div className="flex items-center justify-center mb-0.5">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.schoolName}
                  className="h-20 sm:h-24 w-auto max-w-[190px] object-contain drop-shadow-xs"
                />
              ) : (
                <SchoolCrest className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-xs" />
              )}
            </div>
            
            <p className="text-[11px] sm:text-[12px] font-bold text-amber-700 italic tracking-wider whitespace-nowrap">
              {settings.tagline || "'Ensure the Global Standard'"}
            </p>
            
            {/* School Name - Guaranteed Single Line */}
            <h1 className="text-[16px] sm:text-[18px] md:text-[20px] print:text-[18px] font-black text-slate-950 uppercase tracking-tight whitespace-nowrap mt-0.5 mb-0.5 leading-tight">
              {settings.schoolName}
            </h1>
            
            <p className="text-[11px] sm:text-[12px] text-slate-800 font-semibold leading-tight mb-1 max-w-[500px]">
              {settings.address}
            </p>
            
            <div className="text-[15px] sm:text-[17px] font-black text-slate-950 tracking-wider uppercase mb-1 whitespace-nowrap">
              Student's Progress Report
            </div>
            
            <div className="inline-block border-2 border-slate-700 rounded-full px-4 py-0.5 text-[11px] sm:text-[12px] font-black text-blue-950 bg-blue-50/90 shadow-2xs whitespace-nowrap">
              {result.term || settings.currentTerm}
            </div>
          </div>

          {/* Right: Grading System Reference Table */}
          <div className="w-[165px] sm:w-[172px] flex-shrink-0 flex justify-end pt-0.5">
            <table className="w-full text-[9px] sm:text-[9.5px] border-collapse border border-slate-600 bg-white">
              <thead>
                <tr className="bg-slate-100">
                  <th colSpan={3} className="border border-slate-600 py-0.5 px-1 font-extrabold text-center text-slate-900">
                    Grading System
                  </th>
                </tr>
                <tr className="bg-slate-50 text-[8.5px] sm:text-[9px] font-bold text-slate-800">
                  <th className="border border-slate-600 py-0.5 px-0.5 text-center">Range</th>
                  <th className="border border-slate-600 py-0.5 px-0.5 text-center">Grade</th>
                  <th className="border border-slate-600 py-0.5 px-0.5 text-center">GPA</th>
                </tr>
              </thead>
              <tbody>
                {gradingSystem.map((g) => (
                  <tr key={g.range} className="text-center">
                    <td className="border border-slate-600 py-[1.5px] px-0.5 font-semibold text-slate-800">{g.range}</td>
                    <td className="border border-slate-600 py-[1.5px] px-0.5 font-black text-slate-950">{g.grade}</td>
                    <td className="border border-slate-600 py-[1.5px] px-0.5 font-bold text-slate-900">{g.gpa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Student Profile Info Grid - 3 Rows matching ISC layout */}
        <div className="mb-2 overflow-hidden border border-slate-600">
          <table className="w-full text-[11.5px] border-collapse bg-white">
            <tbody>
              {/* Row 1: Name, Class, Student ID */}
              <tr className="border-b border-slate-600">
                <td className="bg-slate-100/80 border-r border-slate-600 px-2.5 py-1 font-bold text-slate-800 w-[14%] whitespace-nowrap">
                  Student's Name:
                </td>
                <td className="border-r border-slate-600 px-2.5 py-1 font-black text-blue-950 w-[34%] uppercase tracking-tight text-[12.5px] truncate">
                  {student.name}
                </td>
                <td className="bg-slate-100/80 border-r border-slate-600 px-2 py-1 font-bold text-slate-800 w-[8%] whitespace-nowrap">
                  Class:
                </td>
                <td
                  className={`border-r border-slate-600 px-2 py-1 font-black text-blue-950 w-[22%] uppercase whitespace-nowrap ${
                    isNurseryClass ? 'text-[10px] sm:text-[10.5px] tracking-tight' : 'text-[12.5px]'
                  }`}
                >
                  {student.className}
                </td>
                <td className="bg-slate-100/80 border-r border-slate-600 px-2.5 py-1 font-bold text-slate-800 w-[11%] whitespace-nowrap">
                  Student's ID:
                </td>
                <td className="px-2.5 py-1 font-black text-blue-950 w-[11%] text-[12.5px] whitespace-nowrap">
                  {student.studentId}
                </td>
              </tr>
              {/* Row 2: Father's Name, Section, Roll No */}
              <tr className="border-b border-slate-600">
                <td className="bg-slate-100/80 border-r border-slate-600 px-2.5 py-1 font-bold text-slate-800 whitespace-nowrap">
                  Father's Name:
                </td>
                <td className="border-r border-slate-600 px-2.5 py-1 font-black text-blue-950 uppercase text-[12.5px]">
                  {student.fatherName || '-'}
                </td>
                <td className="bg-slate-100/80 border-r border-slate-600 px-2.5 py-1 font-bold text-slate-800 whitespace-nowrap">
                  Section:
                </td>
                <td className="border-r border-slate-600 px-2.5 py-1 font-black text-blue-950 uppercase text-[12.5px]">
                  {displaySection}
                </td>
                <td className="bg-slate-100/80 border-r border-slate-600 px-2.5 py-1 font-bold text-slate-800 whitespace-nowrap">
                  Roll No:
                </td>
                <td className="px-2.5 py-1 font-black text-blue-950 text-[12.5px]">
                  {student.roll}
                </td>
              </tr>
              {/* Row 3: Mother's Name, Group, Session */}
              <tr>
                <td className="bg-slate-100/80 border-r border-slate-600 px-2.5 py-1 font-bold text-slate-800 whitespace-nowrap">
                  Mother's Name:
                </td>
                <td className="border-r border-slate-600 px-2.5 py-1 font-black text-blue-950 uppercase text-[12.5px]">
                  {student.motherName || '-'}
                </td>
                <td className="bg-slate-100/80 border-r border-slate-600 px-2.5 py-1 font-bold text-slate-800 whitespace-nowrap">
                  Group:
                </td>
                <td className="border-r border-slate-600 px-2.5 py-1 font-black text-blue-950 uppercase text-[12.5px]">
                  {displayGroup}
                </td>
                <td className="bg-slate-100/80 border-r border-slate-600 px-2.5 py-1 font-bold text-slate-800 whitespace-nowrap">
                  Session:
                </td>
                <td className="px-2.5 py-1 font-black text-blue-950 text-[12.5px]">
                  {student.session}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Main Obtained Marks Table */}
        <div className="mb-2 overflow-hidden border border-slate-600">
          <table className="w-full text-[11.5px] border-collapse bg-white text-center">
            {isNine ? (
              <>
                <thead>
                  {/* Class 9 Main Header Row */}
                  <tr className="bg-slate-200/90 text-slate-900 font-bold">
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[26px] text-[10.5px] font-black">
                      SI
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-2 text-left w-[165px] text-[11px] font-black">
                      Subject<br />(Total marks)
                    </th>
                    <th colSpan={6} className="border border-slate-600 py-0.5 px-1 bg-slate-200/70 text-[11px] font-black">
                      Obtained Marks<br />
                      <span className="text-[9.5px] font-semibold text-slate-700">({result.term || settings.currentTerm})</span>
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[48px] text-[10px] font-black">
                      Total<br />Obt.<br />Marks
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[44px] text-[10px] font-black">
                      Obt.<br />Marks<br />(%)
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[46px] text-[10px] font-black">
                      Highest<br />Marks
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[42px] text-[10px] font-black">
                      Letter<br />Grade
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[42px] text-[10px] font-black">
                      Grade<br />Point
                    </th>
                  </tr>
                  {/* Class 9 Sub-Header Row */}
                  <tr className="bg-slate-100 text-slate-800 font-bold text-[10px]">
                    <th className="border border-slate-600 py-0.5 px-1 w-[38px]">CQ</th>
                    <th className="border border-slate-600 py-0.5 px-1 w-[38px]">MCQ</th>
                    <th className="border border-slate-600 py-0.5 px-1 w-[52px]">Prac./Oral</th>
                    <th className="border border-slate-600 py-0.5 px-1 w-[38px]">Total</th>
                    <th className="border border-slate-600 py-0.5 px-1 w-[48px] bg-blue-50/40">
                      Total<br />({settings.calculationRules.writtenOralWeight}%)
                    </th>
                    <th className="border border-slate-600 py-0.5 px-1 w-[46px] bg-indigo-50/40">
                      CT<br />({settings.calculationRules.ctWeight}%)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {computedSubjects.map((sub, idx) => {
                    const isOptional = idx === computedSubjects.length - 1 || sub.subjectName.toLowerCase().includes('optional') || sub.subjectName.toLowerCase().includes('agri');
                    const showOptionalHeader = isOptional && (idx === 11 || idx === computedSubjects.length - 1);
                    const gpAbove2 = Math.max(0, sub.gradePoint - 2);

                    return (
                      <React.Fragment key={sub.subjectId}>
                        {showOptionalHeader && (
                          <tr className="bg-slate-100/90 text-left">
                            <td colSpan={13} className="border border-slate-600 py-0.5 px-2 font-black text-[10.5px] text-slate-900">
                              Optional Subject
                            </td>
                          </tr>
                        )}
                        <tr className="hover:bg-slate-50/70">
                          <td className="border border-slate-600 py-0.5 px-1 text-slate-800 font-bold text-[10.5px]">
                            {idx + 1}.
                          </td>
                          <td className="border border-slate-600 py-0.5 px-2 text-left font-bold text-slate-950 text-[11px]">
                            {sub.subjectName} ({sub.totalMarks})
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 text-slate-900 font-bold text-[10.5px]">
                            {sub.cq !== null && sub.cq !== undefined ? sub.cq : (sub.written !== null ? sub.written : '0')}
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 text-slate-900 font-bold text-[10.5px]">
                            {sub.mcq !== null && sub.mcq !== undefined ? sub.mcq : '-'}
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 text-slate-900 font-bold text-[10.5px]">
                            {sub.pracOral !== null && sub.pracOral !== undefined ? sub.pracOral : '-'}
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 font-bold text-slate-950 text-[10.5px]">
                            {sub.totalRaw}
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 text-slate-900 font-bold text-[10.5px]">
                            {sub.totalWeighted.toFixed(2)}
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 text-slate-900 font-bold text-[10.5px]">
                            {sub.ct !== null ? sub.ct : '-'}
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 font-black text-blue-950 text-[11px]">
                            {sub.totalObtained.toFixed(2)}
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 text-slate-900 font-bold text-[10.5px]">
                            {sub.obtainedPercentage}%
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 text-slate-700 font-bold text-[10.5px]">
                            {sub.highestMark.toFixed(2)}
                          </td>
                          <td className={`border border-slate-600 py-0.5 px-1 font-black text-[11px] ${
                            sub.letterGrade === 'F' ? 'text-red-600' : 'text-slate-950'
                          }`}>
                            {sub.letterGrade}
                          </td>
                          <td className="border border-slate-600 py-0.5 px-1 font-black text-slate-950 text-[11px]">
                            {sub.gradePoint.toFixed(2)}
                          </td>
                        </tr>
                        {isOptional && (
                          <tr className="bg-slate-50 font-bold text-[10.5px]">
                            <td colSpan={12} className="border border-slate-600 py-0.5 px-2 text-right font-black text-slate-900">
                              (GP Above 2)
                            </td>
                            <td className="border border-slate-600 py-0.5 px-1 text-center font-black text-blue-950">
                              {gpAbove2.toFixed(2)}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {/* Class 9 Total Row */}
                  <tr className="bg-slate-100 font-bold text-[11px]">
                    <td colSpan={2} className="border border-slate-600 py-1 px-2 text-center text-slate-950 font-black">
                      Total: {totalMarksPossible}
                    </td>
                    <td className="border border-slate-600 py-1 px-1 font-bold text-slate-400">-</td>
                    <td className="border border-slate-600 py-1 px-1 font-bold text-slate-400">-</td>
                    <td className="border border-slate-600 py-1 px-1 font-bold text-slate-400">-</td>
                    <td className="border border-slate-600 py-1 px-1 font-black text-slate-900">{totalRaw}</td>
                    <td className="border border-slate-600 py-1 px-1 font-black text-slate-900">{totalWeighted.toFixed(2)}</td>
                    <td className="border border-slate-600 py-1 px-1 font-black text-slate-900">{totalCt}</td>
                    <td className="border border-slate-600 py-1 px-1 text-blue-950 font-black text-[12px]">{totalObtained.toFixed(2)}</td>
                    <td className="border border-slate-600 py-1 px-1 font-bold text-slate-400">-</td>
                    <td className="border border-slate-600 py-1 px-1 font-bold text-slate-400">-</td>
                    <td className="border border-slate-600 py-1 px-1 font-bold text-slate-400">-</td>
                    <td className="border border-slate-600 py-1 px-1 text-blue-950 font-black text-[12px]">{cgpa.toFixed(2)}</td>
                  </tr>
                </tbody>
              </>
            ) : (
              <>
                <thead>
                  {/* Main Header Row */}
                  <tr className="bg-slate-200/90 text-slate-900 font-bold">
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[28px] text-[11px] font-black">
                      Sl
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-2 text-left w-[185px] text-[11.5px] font-black">
                      Subject<br />(Total marks)
                    </th>
                    <th colSpan={5} className="border border-slate-600 py-1 px-1 bg-slate-200/70 text-[11.5px] font-black">
                      Obtained Marks<br />
                      <span className="text-[10px] font-semibold text-slate-700">({result.term || settings.currentTerm})</span>
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[55px] text-[11px] font-black">
                      Total<br />Obt.<br />Marks
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[50px] text-[11px] font-black">
                      Highest<br />Marks
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[46px] text-[11px] font-black">
                      Letter<br />Grade
                    </th>
                    <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-[46px] text-[11px] font-black">
                      Grade<br />Point
                    </th>
                  </tr>
                  {/* Sub-Header Row - Total (80%) and CT (20%) directly editable! */}
                  <tr className="bg-slate-100 text-slate-800 font-bold text-[10.5px]">
                    <th className="border border-slate-600 py-0.5 px-1 w-[48px]">{isV2Card ? 'Written' : 'WRITTEN'}</th>
                    <th className="border border-slate-600 py-0.5 px-1 w-[48px]">{isV2Card ? 'Prac./Oral' : 'ORAL'}</th>
                    <th className="border border-slate-600 py-0.5 px-1 w-[42px]">Total</th>
                    
                    {/* Editable Total Weight % Header */}
                    <th className="border border-slate-600 py-0.5 px-1 w-[54px] relative group bg-blue-50/40">
                      {editingWeight === 'written' ? (
                        <div className="flex items-center justify-center gap-0.5">
                          <input
                            type="number"
                            min="1"
                            max="100"
                            value={tempWeight}
                            onChange={(e) => setTempWeight(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveWeight()}
                            className="w-10 px-0.5 py-0 text-center font-bold text-blue-900 border border-blue-500 rounded bg-white text-[10px]"
                            autoFocus
                          />
                          <button
                            onClick={handleSaveWeight}
                            className="text-emerald-700 hover:text-emerald-900"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setEditingWeight(null)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => handleStartEdit('written')}
                          className={`cursor-pointer flex flex-col items-center justify-center ${
                            onUpdateSettings ? 'hover:text-blue-700 hover:underline' : ''
                          }`}
                          title={onUpdateSettings ? 'Click to edit weight' : undefined}
                        >
                          <span>Total</span>
                          <span className="flex items-center gap-0.5 font-black text-blue-950">
                            ({settings.calculationRules.writtenOralWeight}%)
                            {!isPrintMode && onUpdateSettings && (
                              <Edit2 className="w-2.5 h-2.5 opacity-40 group-hover:opacity-100" />
                            )}
                          </span>
                        </div>
                      )}
                    </th>
                    {/* Editable CT Weight % Header */}
                    <th className="border border-slate-600 py-0.5 px-1 w-[54px] relative group bg-indigo-50/40">
                      {editingWeight === 'ct' ? (
                        <div className="flex items-center justify-center gap-0.5">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={tempWeight}
                            onChange={(e) => setTempWeight(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveWeight()}
                            className="w-10 px-0.5 py-0 text-center font-bold text-indigo-900 border border-indigo-500 rounded bg-white text-[10px]"
                            autoFocus
                          />
                          <button
                            onClick={handleSaveWeight}
                            className="text-emerald-700 hover:text-emerald-900"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setEditingWeight(null)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => handleStartEdit('ct')}
                          className={`cursor-pointer flex flex-col items-center justify-center ${
                            onUpdateSettings ? 'hover:text-indigo-700 hover:underline' : ''
                          }`}
                          title={onUpdateSettings ? 'Click to edit weight' : undefined}
                        >
                          <span>CT</span>
                          <span className="flex items-center gap-0.5 font-black text-indigo-950">
                            ({settings.calculationRules.ctWeight}%)
                            {!isPrintMode && onUpdateSettings && (
                              <Edit2 className="w-2.5 h-2.5 opacity-40 group-hover:opacity-100" />
                            )}
                          </span>
                        </div>
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {computedSubjects.map((sub, idx) => (
                    <tr key={sub.subjectId} className="hover:bg-slate-50/70">
                      {/* Sl */}
                      <td className="border border-slate-600 py-1 px-1 text-slate-800 font-bold text-[11.5px]">{idx + 1}.</td>
                      {/* Subject Name & Total */}
                      <td className="border border-slate-600 py-1 px-2 text-left font-bold text-slate-950 text-[12.5px]">
                        {sub.subjectName} ({sub.totalMarks})
                      </td>
                      {/* WRITTEN */}
                      <td className="border border-slate-600 py-1 px-1 text-slate-900 font-bold text-[12px]">
                        {sub.hasWritten && sub.written !== null ? sub.written : '-'}
                      </td>
                      {/* ORAL / Prac./Oral */}
                      <td className="border border-slate-600 py-1 px-1 text-slate-900 font-bold text-[12px]">
                        {sub.hasOral && sub.oral !== null ? sub.oral : '-'}
                      </td>
                      {/* Total (Written + Oral) */}
                      <td className="border border-slate-600 py-1 px-1 font-bold text-slate-950 text-[12px]">
                        {(sub.hasWritten && sub.written !== null) || (sub.hasOral && sub.oral !== null) ? sub.totalRaw : '-'}
                      </td>
                      {/* Total (80% or weighted) */}
                      <td className="border border-slate-600 py-1 px-1 text-slate-900 font-bold text-[12px]">
                        {(sub.hasWritten && sub.written !== null) || (sub.hasOral && sub.oral !== null) ? sub.totalWeighted : '-'}
                      </td>
                      {/* CT (20% or weighted) */}
                      <td className="border border-slate-600 py-1 px-1 text-slate-900 font-bold text-[12px]">
                        {sub.hasCt && sub.ct !== null ? sub.ct : '-'}
                      </td>
                      {/* Total Obt. Marks */}
                      <td className="border border-slate-600 py-1 px-1 font-black text-blue-950 text-[12.5px]">
                        {sub.totalObtained}
                      </td>
                      {/* Highest Marks */}
                      <td className="border border-slate-600 py-1 px-1 text-slate-700 font-bold text-[12px]">
                        {sub.highestMark}
                      </td>
                      {/* Letter Grade */}
                      <td className={`border border-slate-600 py-1 px-1 font-black text-[12.5px] ${
                        sub.letterGrade === 'F' ? 'text-red-600' : 'text-slate-950'
                      }`}>
                        {sub.letterGrade}
                      </td>
                      {/* Grade Point */}
                      <td className="border border-slate-600 py-1 px-1 font-black text-slate-950 text-[12.5px]">
                        {sub.gradePoint.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {/* Total Row */}
                  <tr className="bg-slate-100 font-bold text-[12px]">
                    <td colSpan={2} className="border border-slate-600 py-1 px-2 text-center text-slate-950 font-black text-[12.5px]">
                      Total: {totalMarksPossible}
                    </td>
                    <td className="border border-slate-600 py-1 px-1 font-black">{totalWritten}</td>
                    <td className="border border-slate-600 py-1 px-1 font-black">{totalOral}</td>
                    <td className="border border-slate-600 py-1 px-1 font-black">{totalWritten + totalOral}</td>
                    <td className="border border-slate-600 py-1 px-1 font-black">{totalWeighted}</td>
                    <td className="border border-slate-600 py-1 px-1 font-black">{totalCt}</td>
                    <td className="border border-slate-600 py-1 px-1 text-blue-950 font-black text-[13.5px]">{totalObtained}</td>
                    <td className="border border-slate-600 py-1 px-1 font-bold">-</td>
                    <td className="border border-slate-600 py-1 px-1 font-bold">-</td>
                    <td className="border border-slate-600 py-1 px-1 text-blue-950 font-black text-[13.5px]">{cgpa.toFixed(2)}</td>
                  </tr>
                </tbody>
              </>
            )}
          </table>
        </div>

        {/* Result Analysis Table */}
        <div className="mb-2 overflow-hidden border border-slate-600">
          <table className="w-full text-[11.5px] border-collapse bg-white text-center">
            <thead>
              <tr className="bg-slate-200/90 text-slate-900 font-bold">
                <th colSpan={isV2Card ? 4 : 6} className="border border-slate-600 py-0.5 px-2 text-[11.5px] font-black">
                  Result Analysis ({result.term || settings.currentTerm})
                </th>
              </tr>
              <tr className="bg-slate-100 text-slate-800 font-bold text-[10.5px]">
                <th className="border border-slate-600 py-0.5 px-2 w-[40%]">Obtained Marks</th>
                <th className="border border-slate-600 py-0.5 px-2 w-[20%]">CGPA</th>
                <th className="border border-slate-600 py-0.5 px-2 w-[20%]">LG</th>
                <th className="border border-slate-600 py-0.5 px-2 w-[20%]">Failed Sub.</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-[12.5px] font-bold">
                <td className="border border-slate-600 py-1 px-2 text-blue-950 font-black text-[13.5px]">
                  {isNine ? totalObtained.toFixed(2) : totalObtained}
                </td>
                <td className="border border-slate-600 py-1 px-2 text-blue-950 font-black text-[13.5px]">
                  {cgpa.toFixed(2)}
                </td>
                <td className={`border border-slate-600 py-1 px-2 font-black text-[13.5px] ${letterGrade === 'F' ? 'text-red-600' : 'text-blue-950'}`}>
                  {letterGrade}
                </td>
                <td className="border border-slate-600 py-1 px-2">
                  {failedCount > 0 ? (
                    <span className="text-red-600 font-black">{failedCount}</span>
                  ) : (
                    <span className="text-slate-700 font-bold">-</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Comments & Attendance Status Section */}
        <div className="mb-2 grid grid-cols-12 border border-slate-600 bg-white">
          {/* Comments Box - Dynamically determined by student's overall Letter Grade */}
          <div className="col-span-7 flex border-r border-slate-600 p-2 items-center">
            <span className="font-bold text-[12.5px] text-slate-900 mr-2 whitespace-nowrap">
              Comments:
            </span>
            <span className="text-[12px] text-slate-800 font-semibold italic">
              {getGradeComment(letterGrade)}
            </span>
          </div>

          {/* Attendance Status Box */}
          <div className="col-span-5 p-0">
            <table className="w-full text-[10.5px] border-collapse text-center">
              <thead>
                <tr className="bg-slate-200/90 text-slate-900 font-bold">
                  <th colSpan={4} className="border-b border-slate-600 py-0.5 px-1 font-black text-[11px]">
                    Attendance Status
                  </th>
                </tr>
                <tr className="bg-slate-100 text-slate-800 font-bold text-[10px]">
                  <th className="border-r border-slate-600 py-0.5 px-1">School Days</th>
                  <th className="border-r border-slate-600 py-0.5 px-1">Present</th>
                  <th className="border-r border-slate-600 py-0.5 px-1">Absent</th>
                  <th className="py-0.5 px-1">{isV2Card ? 'Conduct & Behaviour' : 'Behaviour'}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="text-[11.5px]">
                  <td className="border-r border-slate-600 py-0.5 px-1 font-bold text-slate-900">
                    {result.attendance?.schoolDays ?? 47}
                  </td>
                  <td className="border-r border-slate-600 py-0.5 px-1 font-bold text-slate-900">
                    {result.attendance?.present ?? 34}
                  </td>
                  <td className="border-r border-slate-600 py-0.5 px-1 font-bold text-slate-900">
                    {result.attendance?.absent ?? 13}
                  </td>
                  <td className="py-0.5 px-1 font-black text-slate-950">
                    {result.attendance?.behaviour || 'Keep it up'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Spacious Gap pushing signatures down */}
      <div className="flex-grow min-h-[90px] sm:min-h-[130px] print:min-h-[50mm]" />

      {/* Signatures Row - 3 Signatories */}
      <div className="grid grid-cols-3 gap-6 text-center mb-1 px-8 pt-2">
        <div>
          <div className="border-t-2 border-slate-800 w-44 mx-auto pt-1 font-bold text-[12.5px] text-slate-950">
            {settings.signatories.classTeacher || 'Class Teacher'}
          </div>
        </div>
        <div>
          <div className="border-t-2 border-slate-800 w-44 mx-auto pt-1 font-bold text-[12.5px] text-slate-950">
            {settings.signatories.coordinator || 'Coordinator'}
          </div>
        </div>
        <div>
          <div className="border-t-2 border-slate-800 w-44 mx-auto pt-1 font-bold text-[12.5px] text-slate-950">
            {settings.signatories.principal || 'Principal'}
          </div>
        </div>
      </div>
    </div>
  );
};
