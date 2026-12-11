import React from 'react';
import {
  Bell,
  Sparkles,
  Sun,
  Moon,
  ChevronDown,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { StudentProfile, UserRole } from '../types';
import { AuthenticatedSession } from '../types/auth';

interface NavbarProps {
  currentRole: UserRole;
  activeTab: string;
  session: AuthenticatedSession;
  onSignOut: () => void;
  onOpenAccountProfile: () => void;
  students: StudentProfile[];
  selectedStudent: StudentProfile;
  onSelectStudent: (student: StudentProfile) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenAiInsights: () => void;
  onOpenNotifications: () => void;
  unreadNotifsCount: number;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  activeTab,
  session,
  onSignOut,
  onOpenAccountProfile,
  students,
  selectedStudent,
  onSelectStudent,
  darkMode,
  onToggleDarkMode,
  onOpenAiInsights,
  onOpenNotifications,
  unreadNotifsCount,
  sidebarOpen,
  onToggleSidebar,
}) => {
  return (
    <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center px-4 sm:px-6 justify-between shrink-0 z-30 sticky top-0 transition-colors">
      {/* Left: Brand & Mobile Toggle */}
      <div className="flex items-center space-x-3">
        <button
          id="mobile-sidebar-toggle-btn"
          onClick={onToggleSidebar}
          className="md:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
          aria-label="Toggle menu"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <div className="flex items-center space-x-2.5">
          <img src="/assets/talentedge-logo.png" alt="Talent Edge logo" className="h-10 w-10 object-contain shrink-0" />
          <div className="flex flex-col justify-center">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5 leading-tight">
              <span>Talent Edge</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold italic text-xs sm:text-sm">
                Bootcamp
              </span>
            </h1>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium tracking-tight leading-none mt-0.5">
              Placement Accelerator Program
            </p>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        {/* Active Role Pill */}
        <div className="hidden sm:flex items-center bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 rounded-full border border-indigo-100 dark:border-indigo-900/60">
          <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 uppercase tracking-wide">
            {currentRole === 'admin'
              ? 'Admin Mode'
              : currentRole === 'trainer'
              ? 'Trainer Mode'
              : currentRole === 'panelist'
              ? 'Panelist Mode'
              : 'Student Mode'}
          </span>
        </div>

        {/* Candidate switcher for authorized workspace staff */}
        {currentRole !== 'student' && !(currentRole === 'admin' && activeTab === 'analytics') && students.length > 0 && (
          <div className="relative hidden md:block">
            <select
              id="student-switcher-select"
              value={selectedStudent.id}
              onChange={(e) => {
                const s = students.find((st) => st.id === e.target.value);
                if (s) onSelectStudent(s);
              }}
              className="text-xs font-medium pl-2.5 pr-7 py-1 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500 appearance-none"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.rollNo})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        )}

        {/* AI Insights Action */}
        <button
          id="ai-insights-btn"
          onClick={onOpenAiInsights}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors"
          title="AI Placement Insights & Predictions"
        >
          <Sparkles className="w-3.5 h-3.5 animate-pulse" />
          <span className="hidden sm:inline">AI Doctor</span>
        </button>

        {/* Notifications Button */}
        <button
          id="notifications-btn"
          onClick={onOpenNotifications}
          className="relative p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadNotifsCount > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" />
          )}
        </button>

        {/* Theme Toggle */}
        <button
          id="dark-mode-toggle-btn"
          onClick={onToggleDarkMode}
          className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Toggle theme"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Authenticated user and sign out */}
        <div className="flex items-center space-x-2.5 border-l border-slate-200 dark:border-slate-800 pl-3 sm:pl-4">
          <div className="text-right hidden sm:block leading-tight">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              {session.user.name}
            </div>
            <div className="max-w-36 truncate text-[10px] text-slate-500 dark:text-slate-400">{session.workspace.name}</div>
          </div>
          <button type="button" onClick={onOpenAccountProfile} className="group flex items-center gap-2 rounded-lg p-1 text-left hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:hover:bg-slate-800" title="Open account profile" aria-label="Open account profile">
            <span className="hidden md:block text-[10px] font-semibold text-slate-500 group-hover:text-indigo-600 dark:text-slate-400">My profile</span>
            {session.user.avatar ? (
              <img src={session.user.avatar} alt="" className="h-8 w-8 rounded-full bg-slate-200 border-2 border-white dark:border-slate-800 shadow-xs object-cover" />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-indigo-100 text-[11px] font-bold text-indigo-700 shadow-xs dark:border-slate-800 dark:bg-indigo-950 dark:text-indigo-300">
                {session.user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U'}
              </span>
            )}
          </button>
          <button onClick={onSignOut} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800" title="Sign out" aria-label="Sign out"><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
    </header>
  );
};
