import React, { useState } from 'react';
import { School, Lock, User, KeyRound, ShieldCheck, ArrowRight } from 'lucide-react';
import { SchoolSettings } from '../types';

interface LoginModalProps {
  settings: SchoolSettings;
  onLogin: (user: { name: string; role: 'admin' | 'teacher'; email: string }) => void;
}

export const LoginView: React.FC<LoginModalProps> = ({ settings, onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanInput = email.trim().toLowerCase();
    const adminEmail = (settings.adminEmail || 'Minarmd121@gmail.com').trim().toLowerCase();
    const adminPass = settings.auth?.adminPassword || 'Minarmd121';

    // 1. Check Admin Login
    if (
      (cleanInput === adminEmail || cleanInput === 'minarmd121@gmail.com' || cleanInput === 'admin@isc.edu.bd' || cleanInput === 'admin' || cleanInput === 'headmaster') &&
      (password === adminPass || password === 'Minarmd121' || password === 'admin')
    ) {
      onLogin({
        name: 'Headmaster / Admin',
        role: 'admin',
        email: settings.adminEmail || 'Minarmd121@gmail.com',
      });
      return;
    }

    // 2. Check Operator / Teacher Login from operators list
    const operators = settings.operators || [];
    const matchedOp = operators.find(
      (op) =>
        (op.username.toLowerCase() === cleanInput || op.name.toLowerCase() === cleanInput) &&
        op.password === password
    );

    if (matchedOp) {
      onLogin({
        name: matchedOp.name,
        role: 'teacher',
        email: matchedOp.username,
      });
      return;
    }

    // 3. Fallback teacher password check
    if ((cleanInput.includes('teacher') || cleanInput.includes('operator')) && password === (settings.auth?.teacherPassword || 'teacher')) {
      onLogin({
        name: 'Authorized Operator',
        role: 'teacher',
        email: email,
      });
      return;
    }

    alert('Incorrect Username/Email or Password. Please check your credentials.');
  };

  return (
    <div className="min-h-screen bg-slate-50 relative flex flex-col items-center justify-center p-4 overflow-hidden">
      {/* Background Geometric Tech Pattern */}
      <div className="absolute inset-0 opacity-40 pointer-events-none" style={{
        backgroundImage: `radial-gradient(#93c5fd 1px, transparent 1px), radial-gradient(#93c5fd 1px, #f8fafc 1px)`,
        backgroundSize: '40px 40px',
        backgroundPosition: '0 0, 20px 20px'
      }} />

      <div className="max-w-lg w-full bg-white rounded-xl shadow-lg relative z-10 border border-slate-200 overflow-hidden">
        {/* Top Header / Logo Section */}
        <div className="p-6 pb-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100">
          <div className="border border-amber-400 bg-amber-50/30 p-2.5 rounded-lg flex items-center gap-3 shadow-2xs">
            <div className="w-10 h-10 bg-amber-800 text-amber-100 rounded flex items-center justify-center font-black text-lg shadow-sm">
              V
            </div>
            <div>
              <h1 className="text-xs font-black tracking-wide text-slate-900">INTELLIGENTSIA</h1>
              <p className="text-[11px] font-bold text-slate-800">SCHOOL & COLLEGE</p>
              <span className="text-[9px] text-amber-900 italic font-semibold">‘Ensure the Global Standard’</span>
            </div>
          </div>

          {/* LOGIN PANEL Header Tab */}
          <div className="bg-sky-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm font-bold text-xs">
            <User className="w-4 h-4" />
            <span>LOGIN PANEL</span>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 pt-5 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Institution Dropdown */}
            <div>
              <div className="relative">
                <select
                  aria-label="Select Institution"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 outline-hidden focus:ring-2 focus:ring-sky-500 cursor-pointer"
                >
                  <option value="ISC">Intelligentsia School and College - ISC</option>
                </select>
              </div>
            </div>

            {/* Username / Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Username / Admin Email
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-hidden bg-white text-slate-800"
                  placeholder="admin@isc.edu.bd or operator1"
                  required
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-hidden bg-white text-slate-800"
                  placeholder="Password"
                  required
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Submit Button & Forgot Password */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-6 rounded-lg shadow-sm transition-all cursor-pointer text-xs"
              >
                Log In
              </button>
              
              <button
                type="button"
                onClick={() => alert('Please contact the Main Administrator to reset your password.')}
                className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
