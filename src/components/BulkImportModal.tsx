import React, { useState } from 'react';
import { Student } from '../types';
import { parseStudentText } from '../utils/studentParser';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Download,
  X,
  Plus,
} from 'lucide-react';

interface BulkImportModalProps {
  onImport: (students: Student[]) => void;
  onClose: () => void;
  defaultSession?: string;
}

export const BulkImportModal: React.FC<BulkImportModalProps> = ({
  onImport,
  onClose,
  defaultSession = '2026',
}) => {
  const [inputText, setInputText] = useState('');
  const [fileName, setFileName] = useState('');
  const [defaultClass, setDefaultClass] = useState('NURSERY (BM-MID)');
  const [defaultSection, setDefaultSection] = useState('BANGLA MEDIUM');
  const [defaultGroup, setDefaultGroup] = useState('COMMON');
  const [session, setSession] = useState(defaultSession);
  const [isLoading, setIsLoading] = useState(false);
  const [parsedStudents, setParsedStudents] = useState<Student[]>([]);

  // Parse text whenever text or default class/section changes
  const handleParse = (text: string) => {
    setInputText(text);
    const result = parseStudentText(text, defaultClass, defaultSection, session, defaultGroup);
    setParsedStudents(result);
  };

  // Handle File Upload (.xlsx, .xls, .docx, .txt, .csv)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setIsLoading(true);
    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const csvData = XLSX.utils.sheet_to_csv(worksheet);
        handleParse(csvData);
      } else if (file.name.endsWith('.docx')) {
        // Extract raw text from Word .docx file using mammoth
        const arrayBuffer = await file.arrayBuffer();
        const res = await mammoth.extractRawText({ arrayBuffer });
        handleParse(res.value);
      } else {
        // Plain text or CSV
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = event.target?.result as string;
          handleParse(content);
        };
        reader.readAsText(file);
      }
    } catch (err) {
      console.error('File parsing error:', err);
      alert('Error parsing Excel or text file.');
    } finally {
      setIsLoading(false);
    }
  };

  // Load sample demo list
  const handleLoadSample = () => {
    const sample = `Roll\tName\tStudent ID\tFather's Name\tMother's Name
25100025\tZARIYAT AMAYRAH SHRISH\t25100025\tABDULLA AL ZUBAYAR\tSADIYA JANNAT
25100026\tPROKRITI SING DRUTI\t25100026\tSHIMUL SING\tPUJA RANI
25100027\tAHSANUL HAQUE RAIYAN\t25100027\tAMINUL HAQUE\tRASHIDA BEGUM
25100028\tMAISHA JAHAN NOOR\t25100028\tMAHMUDUL HASAN\tNUSRAT JAHAN
25100029\tTAHMID HASAN TAHSIN\t25100029\tKAMRUL HASAN\tSHIRIN AKTER`;
    handleParse(sample);
  };

  const handleConfirmImport = () => {
    if (parsedStudents.length === 0) return;
    onImport(parsedStudents);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Bulk Import</h3>
              <p className="text-xs text-slate-500">
                Supports Word (.docx), Plain Text (.txt), CSV
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Configurations for imported batch */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Class:</label>
            <select
              value={defaultClass}
              onChange={(e) => {
                setDefaultClass(e.target.value);
                if (inputText) handleParse(inputText);
              }}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-semibold text-slate-800"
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
            <label className="block font-semibold text-slate-700 mb-1">Section / Medium:</label>
            <select
              value={defaultSection}
              onChange={(e) => {
                setDefaultSection(e.target.value);
                if (inputText) handleParse(inputText);
              }}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-semibold text-slate-800"
            >
              <option value="BANGLA MEDIUM">BANGLA MEDIUM</option>
              <option value="ENGLISH VERSION">ENGLISH VERSION</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Group:</label>
            <select
              value={defaultGroup}
              onChange={(e) => {
                setDefaultGroup(e.target.value);
                if (inputText) handleParse(inputText);
              }}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-semibold text-slate-800"
            >
              <option value="COMMON">COMMON</option>
              <option value="SCIENCE">SCIENCE</option>
              <option value="BUSINESS STUDIES">BUSINESS STUDIES</option>
              <option value="HUMANITIES">HUMANITIES</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Session:</label>
            <input
              type="text"
              value={session}
              onChange={(e) => {
                setSession(e.target.value);
                if (inputText) handleParse(inputText);
              }}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-semibold text-slate-800"
              placeholder="2026"
            />
          </div>
        </div>

        {/* Upload Zone & Text Paste Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* File Upload Zone */}
          <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-5 text-center flex flex-col items-center justify-center bg-slate-50/50 hover:bg-blue-50/20 transition-colors">
            <UploadCloud className="w-10 h-10 text-blue-600 mb-2" />
            <span className="text-xs font-bold text-slate-800">
              Upload Word (.docx) or Text (.txt)
            </span>
            <p className="text-[11px] text-slate-500 mt-1 mb-3">Drag & drop or click to upload</p>
            <label className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs cursor-pointer shadow-xs transition-colors">
              <span>Select File</span>
              <input
                type="file"
                accept=".docx,.txt,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            {fileName && (
              <div className="mt-3 text-xs font-semibold text-emerald-700 flex items-center gap-1">
                <FileText className="w-4 h-4" />
                <span>{fileName}</span>
              </div>
            )}
            {isLoading && (
              <span className="text-xs text-blue-600 font-medium mt-2 animate-pulse">Processing...</span>
            )}
          </div>

          {/* Paste Text Area */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-700">Or paste raw text:</span>
              <button
                type="button"
                onClick={handleLoadSample}
                className="text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Load Demo</span>
              </button>
            </div>
            <textarea
              rows={6}
              value={inputText}
              onChange={(e) => handleParse(e.target.value)}
              placeholder={`Example:\n1. ZARIYAT AMAYRAH SHRISH - 25100025\n2. PROKRITI SING DRUTI - 25100026\nOr copy from Excel`}
              className="w-full flex-1 p-2.5 text-xs font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 outline-hidden"
            />
          </div>
        </div>

        {/* Parsed Preview Table */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Parsed Preview ({parsedStudents.length} students found)</span>
            </h4>
            {parsedStudents.length > 0 && (
              <span className="text-[11px] text-emerald-700 font-semibold">Ready to import</span>
            )}
          </div>
          <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl">
            {parsedStudents.length > 0 ? (
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-semibold sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Roll</th>
                    <th className="py-2 px-3">Name</th>
                    <th className="py-2 px-3">ID</th>
                    <th className="py-2 px-3">Father</th>
                    <th className="py-2 px-3">Class/Sec</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {parsedStudents.map((s, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-1.5 px-3 font-bold text-blue-700">{s.roll}</td>
                      <td className="py-1.5 px-3 font-semibold text-slate-900">{s.name}</td>
                      <td className="py-1.5 px-3 text-slate-700">{s.studentId}</td>
                      <td className="py-1.5 px-3 text-slate-600">{s.fatherName}</td>
                      <td className="py-1.5 px-3 text-slate-600">
                        {s.className} ({s.section})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs">No students parsed yet</div>
            )}
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={parsedStudents.length === 0}
            onClick={handleConfirmImport}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Import {parsedStudents.length} Students</span>
          </button>
        </div>
      </div>
    </div>
  );
};
