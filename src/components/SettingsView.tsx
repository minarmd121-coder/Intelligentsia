import React, { useState } from 'react';
import { SchoolSettings, SubjectConfig, Student, ExamResult } from '../types';
import { 
  Settings as SettingsIcon, 
  Upload, 
  Image, 
  Save, 
  Download, 
  UploadCloud, 
  RotateCcw, 
  CheckCircle2, 
  Sliders, 
  ShieldCheck, 
  Building, 
  Calendar, 
  FileCheck, 
  CloudUpload,
  Trash2,
} from 'lucide-react';
import { DEFAULT_SCHOOL_SETTINGS, DEFAULT_SUBJECTS, INITIAL_STUDENTS, INITIAL_RESULTS } from '../utils/initialData';

interface SettingsViewProps {
  settings: SchoolSettings;
  onUpdateSettings: (settings: SchoolSettings) => void;
  subjects: SubjectConfig[];
  students: Student[];
  results: ExamResult[];
  onRestoreAllData: (data: {
    settings: SchoolSettings;
    subjects: SubjectConfig[];
    students: Student[];
    results: ExamResult[];
  }) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  subjects,
  students,
  results,
  onRestoreAllData,
}) => {
  const [formData, setFormData] = useState<SchoolSettings>({ ...settings });
  const [showSaveAlert, setShowSaveAlert] = useState(false);
  const [viewMode, setViewMode] = useState<'main' | 'dynamic-website' | 'form'>('main');

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = document.createElement('img');
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 250;
        const MAX_HEIGHT = 250;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        let newLogoUrl = '';
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          newLogoUrl = canvas.toDataURL('image/jpeg', 0.85);
        } else {
          newLogoUrl = event.target?.result as string;
        }

        const updated = { ...formData, logoUrl: newLogoUrl };
        setFormData(updated);
        onUpdateSettings(updated);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(formData);
    setShowSaveAlert(true);
    setTimeout(() => setShowSaveAlert(false), 3000);
  };

  // Full Database Backup to JSON file
  const handleBackupDownload = () => {
    const data = {
      settings: formData,
      subjects,
      students,
      results,
      exportDate: new Date().toISOString(),
      version: '1.0',
    };
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ISC_Result_System_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Restore Database from JSON file
  const handleRestoreUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.settings && parsed.students) {
          onRestoreAllData(parsed);
          setFormData(parsed.settings);
          alert('Data restored successfully!');
        } else {
          alert('Invalid backup file format.');
        }
      } catch (err) {
        console.error(err);
        alert('Error parsing backup file.');
      }
    };
    reader.readAsText(file);
  };

  // Reset to default sample
  const handleResetToDefault = () => {
    if (confirm('Are you sure you want to reset all data to ISC defaults? This action is irreversible.')) {
      onRestoreAllData({
        settings: DEFAULT_SCHOOL_SETTINGS,
        subjects: DEFAULT_SUBJECTS,
        students: INITIAL_STUDENTS,
        results: INITIAL_RESULTS,
      });
      setFormData(DEFAULT_SCHOOL_SETTINGS);
    }
  };

  if (viewMode === 'main') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Banner matching Reference Picture 12 */}
        <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="font-bold text-sm tracking-wide">
            {settings.schoolName} : {settings.currentSession}
          </div>
          <div className="text-xs text-emerald-200">
            EduTech Soft / Settings & Dynamic Website
          </div>
        </div>

        {/* Main Content Card matching Reference Picture 12 */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center shadow-inner">
              <div className="relative w-8 h-8 flex items-center justify-center">
                <div className="absolute inset-0 bg-amber-400 rounded-full opacity-80 animate-pulse"></div>
                <SettingsIcon className="w-6 h-6 text-slate-800 relative z-10" />
              </div>
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900">Settings & Dynamic Website</h1>
              <p className="text-xs text-slate-500">Configure portal settings and system preferences</p>
            </div>
          </div>

          <div className="border-b-2 border-emerald-700 pb-1 font-black text-xs text-emerald-800 uppercase tracking-wide">
            Dynamic Website
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
            <div
              onClick={() => setViewMode('dynamic-website')}
              className="bg-white hover:bg-slate-50 p-6 rounded-2xl border border-slate-200 hover:border-emerald-400 transition-all cursor-pointer shadow-2xs group flex flex-col items-center text-center space-y-3"
            >
              <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center group-hover:scale-105 transition-transform shadow-inner">
                <span className="font-mono font-black text-xl">&lt;/&gt;</span>
              </div>
              <h3 className="font-bold text-slate-900 text-sm">Dynamic Website</h3>
              <p className="text-[11px] text-slate-500">Manage school website config & branding</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'dynamic-website') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Banner matching Reference Picture 13 */}
        <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="font-bold text-sm tracking-wide">
            {settings.schoolName} : {settings.currentSession}
          </div>
          <div className="text-xs text-emerald-200">
            EduTech Soft / Settings & Dynamic Website
          </div>
        </div>

        {/* Main Content Card matching Reference Picture 13 */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center shadow-inner">
                <span className="font-mono font-black text-lg">&lt;/&gt;</span>
              </div>
              <h1 className="text-lg font-black text-slate-900">Dynamic Website</h1>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('main')}
              className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>&lt; Back</span>
            </button>
          </div>

          <div className="border-b-2 border-emerald-600 pb-1 font-black text-xs text-emerald-800 uppercase tracking-wide">
            Dynamic Website Management
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 pt-2">
            {[
              { title: 'Top Menu', desc: 'Configure navigation items', icon: '📝' },
              { title: 'Banners', desc: 'Manage hero banner sliders', icon: '🎨' },
              { title: 'CMS', desc: 'Pages, notices & articles', icon: '📦' },
              { title: 'Photo Gallery', desc: 'Upload school albums', icon: '🖼️' },
              { title: 'Notice Board', desc: 'Official announcements', icon: '📰' },
            ].map((item, idx) => (
              <div
                key={idx}
                onClick={() => setViewMode('form')}
                className="bg-white hover:bg-slate-50 p-6 rounded-2xl border border-slate-200 hover:border-emerald-400 transition-all cursor-pointer shadow-2xs group flex flex-col items-center text-center space-y-3"
              >
                <div className="w-16 h-16 rounded-2xl bg-slate-100 group-hover:bg-emerald-50 text-2xl flex items-center justify-center transition-colors shadow-inner">
                  {item.icon}
                </div>
                <h3 className="font-bold text-slate-900 text-xs">{item.title}</h3>
                <p className="text-[10px] text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-emerald-800 text-white px-6 py-3 rounded-2xl shadow-sm flex items-center justify-between">
        <div className="font-bold text-sm tracking-wide">
          {settings.schoolName} : {settings.currentSession}
        </div>
        <div className="text-xs text-emerald-200">
          EduTech Soft / Settings & Dynamic Website
        </div>
      </div>

      {/* Header */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-blue-600" />
            <span>General Settings (Settings)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Configure school info and calculation rules.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setViewMode('main')}
            className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <span>&lt; Back</span>
          </button>
          {showSaveAlert && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Saved!</span>
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* School Branding & Logo Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
            <Building className="w-4 h-4 text-blue-600" />
            <span>Branding (School Branding & Logo)</span>
          </h3>
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            {/* Logo Preview & Upload */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden relative shadow-inner">
                {formData.logoUrl ? (
                  <img
                    src={formData.logoUrl}
                    alt="School Logo"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <div className="text-center p-2">
                    <Image className="w-7 h-7 mx-auto text-slate-400 mb-1" />
                    <span className="text-[10px] text-slate-500 font-semibold block">No Logo</span>
                  </div>
                )}
              </div>
              <label className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold cursor-pointer border border-blue-200 flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              {formData.logoUrl && (
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, logoUrl: '' })}
                  className="text-[10px] text-red-500 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
            {/* Inputs */}
            <div className="flex-1 space-y-3 text-xs w-full">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  School Name: *
                </label>
                <input
                  type="text"
                  required
                  value={formData.schoolName}
                  onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Short Name:
                  </label>
                  <input
                    type="text"
                    value={formData.shortName}
                    onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tagline:
                  </label>
                  <input
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg italic"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Address:
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Global Calculation Formula Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <span>Calculation Rules (Dynamic Calculation Rules)</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <label className="block font-bold text-slate-800 mb-1">
                Written + Oral Weight (%):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.calculationRules.writtenOralWeight}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      calculationRules: {
                        ...formData.calculationRules,
                        writtenOralWeight: Number(e.target.value) || 80,
                      },
                    })
                  }
                  className="w-20 px-2 py-1.5 border border-slate-300 rounded-lg font-bold text-sm bg-white"
                />
                <span className="text-slate-500 font-semibold">%</span>
              </div>
              <span className="text-[11px] text-slate-400 mt-1 block">Default: 80%</span>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <label className="block font-bold text-slate-800 mb-1">
                Class Test (CT) Weight (%):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="50"
                  disabled={!formData.calculationRules.enableCt}
                  value={formData.calculationRules.ctWeight}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      calculationRules: {
                        ...formData.calculationRules,
                        ctWeight: Number(e.target.value) || 20,
                      },
                    })
                  }
                  className="w-20 px-2 py-1.5 border border-slate-300 rounded-lg font-bold text-sm bg-white disabled:bg-slate-100"
                />
                <span className="text-slate-500 font-semibold">%</span>
              </div>
              <span className="text-[11px] text-slate-400 mt-1 block">Default: 20%</span>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between">
              <div>
                <span className="block font-bold text-slate-800 mb-1">Options:</span>
                <div className="space-y-1 mt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.calculationRules.enableCt}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          calculationRules: {
                            ...formData.calculationRules,
                            enableCt: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-blue-600"
                    />
                    <span>Enable (CT)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.calculationRules.enableOral}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          calculationRules: {
                            ...formData.calculationRules,
                            enableOral: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-blue-600"
                    />
                    <span>Enable (Oral)</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Exam Dates & Session Details */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <span>Exam Config (Terms & Dates)</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Current Term:
              </label>
              <input
                type="text"
                value={formData.currentTerm}
                onChange={(e) => setFormData({ ...formData, currentTerm: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Session:
              </label>
              <input
                type="text"
                value={formData.currentSession}
                onChange={(e) => setFormData({ ...formData, currentSession: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Publish Date:
              </label>
              <input
                type="text"
                value={formData.resultPublishDate}
                onChange={(e) => setFormData({ ...formData, resultPublishDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Print Date:
              </label>
              <input
                type="text"
                value={formData.resultPrintDate}
                onChange={(e) => setFormData({ ...formData, resultPrintDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Signatures Configuration */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
            <FileCheck className="w-4 h-4 text-purple-600" />
            <span>Signatures</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Class Teacher:</label>
              <input
                type="text"
                value={formData.signatories.classTeacher}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatories: { ...formData.signatories, classTeacher: e.target.value },
                  })
                }
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Coordinator:</label>
              <input
                type="text"
                value={formData.signatories.coordinator}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatories: { ...formData.signatories, coordinator: e.target.value },
                  })
                }
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Principal (পদবি):</label>
              <input
                type="text"
                value={formData.signatories.principal}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatories: { ...formData.signatories, principal: e.target.value },
                  })
                }
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold"
              />
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3">
            <div className="w-full sm:w-1/2">
              <label className="block font-semibold text-slate-700 mb-1 text-xs">
                Principal Name (প্রিন্সিপাল স্যারের নাম - স্বাক্ষরের নিচে):
              </label>
              <input
                type="text"
                placeholder="e.g. Md. Faruq Hossain"
                value={formData.signatories.principalName || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    signatories: { ...formData.signatories, principalName: e.target.value },
                  })
                }
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 bg-amber-50/30"
              />
              <span className="text-[10.5px] text-slate-500 mt-0.5 block">
                রেজাল্ট কার্ডে Principal লেখার একটু নিচে এই নামটি প্রদর্শিত হবে।
              </span>
            </div>
          </div>
        </div>

        {/* Admin & Operator Accounts Management */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Admin & Operator Access Management (অ্যাডমিন ও অপারেটর অ্যাকাউন্ট)</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Admin Email / Username:</label>
              <input
                type="text"
                value={formData.adminEmail || 'admin@isc.edu.bd'}
                onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Admin Password:</label>
              <input
                type="text"
                value={formData.auth?.adminPassword || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    auth: { ...formData.auth, adminPassword: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-semibold"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold text-slate-800">
                Operator / Teacher Accounts (কম্পিউটার অপারেটর ও শিক্ষকবৃন্দ - {formData.operators?.length || 0}/10)
              </h4>
              <button
                type="button"
                onClick={() => {
                  const ops = formData.operators || [];
                  if (ops.length >= 10) {
                    alert('Maximum 10 operator accounts allowed.');
                    return;
                  }
                  const newOp = {
                    id: `op-${Date.now()}`,
                    name: `Operator ${ops.length + 1}`,
                    username: `operator${ops.length + 1}`,
                    password: '123',
                  };
                  setFormData({ ...formData, operators: [...ops, newOp] });
                }}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                + Add Operator
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {(formData.operators || []).map((op, idx) => (
                <div key={op.id} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 w-6">#{idx + 1}</span>
                  <input
                    type="text"
                    placeholder="Name"
                    value={op.name}
                    onChange={(e) => {
                      const updated = [...(formData.operators || [])];
                      updated[idx].name = e.target.value;
                      setFormData({ ...formData, operators: updated });
                    }}
                    className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Username"
                    value={op.username}
                    onChange={(e) => {
                      const updated = [...(formData.operators || [])];
                      updated[idx].username = e.target.value;
                      setFormData({ ...formData, operators: updated });
                    }}
                    className="w-28 px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Password"
                    value={op.password}
                    onChange={(e) => {
                      const updated = [...(formData.operators || [])];
                      updated[idx].password = e.target.value;
                      setFormData({ ...formData, operators: updated });
                    }}
                    className="w-24 px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const updated = (formData.operators || []).filter((_, i) => i !== idx);
                      setFormData({ ...formData, operators: updated });
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Delete Operator"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <span className="text-[11px] text-slate-500 mt-2 block">
              অপারেটররা শুধুমাত্র 'নম্বর এন্ট্রি' (Marks Entry) এবং শিক্ষার্থী দেখতে পারবেন। অ্যাডমিন প্যানেল, সেটিংস বা বাল্ক ইম্পোর্ট তাদের জন্য লক/হাইড থাকবে।
            </span>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md cursor-pointer transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* Data Counter Service & Security (Full Backup & Restore) */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">Data Maintenance (Data Counter & Security)</h3>
              <p className="text-[11px] text-slate-400">Full local backup and restore tools.</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {/* Download JSON Backup */}
          <button
            type="button"
            onClick={handleBackupDownload}
            className="p-3.5 bg-slate-800 hover:bg-slate-700/80 rounded-xl border border-slate-700 flex flex-col items-center text-center gap-2 transition-colors cursor-pointer group"
          >
            <Download className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-bold text-white">Download Backup (.json)</span>
            <span className="text-[10px] text-slate-400">Secure JSON Format</span>
          </button>
          {/* Upload JSON Restore */}
          <label className="p-3.5 bg-slate-800 hover:bg-slate-700/80 rounded-xl border border-slate-700 flex flex-col items-center text-center gap-2 transition-colors cursor-pointer group">
            <UploadCloud className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-bold text-white">Restore Data</span>
            <span className="text-[10px] text-slate-400">Upload JSON</span>
            <input
              type="file"
              accept=".json"
              onChange={handleRestoreUpload}
              className="hidden"
            />
          </label>
          {/* Reset Demo Data */}
          <button
            type="button"
            onClick={handleResetToDefault}
            className="p-3.5 bg-slate-800 hover:bg-red-950/40 rounded-xl border border-slate-700 flex flex-col items-center text-center gap-2 transition-colors cursor-pointer group"
          >
            <RotateCcw className="w-5 h-5 text-amber-400 group-hover:rotate-180 transition-transform duration-500" />
            <span className="text-[11px] font-bold text-white">Factory Reset</span>
            <span className="text-[10px] text-slate-400">Restore ISC Defaults</span>
          </button>
        </div>
      </div>
    </div>
  );
};
