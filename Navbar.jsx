import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Activity, 
  Search, 
  Calendar, 
  Clock, 
  FileText, 
  LayoutDashboard, 
  User, 
  LogOut, 
  LogIn, 
  Menu, 
  X, 
  ShieldAlert,
  ChevronDown,
  Bot
} from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout, switchDemoRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const handleRoleSwitch = async (role) => {
    setRoleDropdownOpen(false);
    await switchDemoRole(role);
    if (role === 'admin') navigate('/admin');
    else if (role === 'doctor') navigate('/doctor');
    else navigate('/dashboard');
  };

  const navLinks = [
    { label: 'Home', path: '/', icon: Activity },
    { label: 'Find Doctor', path: '/find-doctor', icon: Search },
    { label: 'Appointments', path: '/appointments', icon: Calendar },
    { label: 'Live Queue', path: '/live-queue', icon: Clock },
    { label: 'Upload Report', path: '/upload-report', icon: FileText },
    { label: 'AI Agent', path: '/ai-agent', icon: Bot },
    { label: 'Dashboard', path: user?.role === 'admin' ? '/admin' : user?.role === 'doctor' ? '/doctor' : '/dashboard', icon: LayoutDashboard }
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
      {/* College Prototype Top Disclaimer Bar */}
      <div className="bg-gradient-to-r from-sky-900 to-slate-900 text-sky-100 text-xs py-1 px-4 text-center font-medium flex items-center justify-center gap-2">
        <ShieldAlert className="w-3.5 h-3.5 text-sky-400" />
        <span>MediQueue College Prototype: Administrative scheduling & queue management only. No clinical diagnoses provided.</span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Tagline */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-tealbrand-500 flex items-center justify-center shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              <Activity className="w-6 h-6 text-white stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-brand-700 via-brand-600 to-tealbrand-600 bg-clip-text text-transparent">
                MediQueue
              </span>
              <span className="hidden sm:block text-[10px] text-slate-500 font-medium -mt-1 tracking-wide">
                Less Waiting. Smarter Healthcare.
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    active 
                      ? 'bg-brand-50 text-brand-700 shadow-sm' 
                      : 'text-slate-600 hover:text-brand-600 hover:bg-slate-100/70'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action / Role Switcher / Auth */}
          <div className="hidden md:flex items-center gap-3">
            {/* Quick Demo Persona Switcher */}
            <div className="relative">
              <button
                onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-full border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 transition-colors"
                title="Switch demo persona for testing"
              >
                <span className="w-2 h-2 rounded-full bg-tealbrand-500 animate-ping"></span>
                <span>Role: {user ? user.role.toUpperCase() : 'DEMO SELECT'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-sky-600" />
              </button>

              {roleDropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50">
                  <div className="px-3 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Instant Demo Switch
                  </div>
                  <button
                    onClick={() => handleRoleSwitch('patient')}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span>Patient (John Doe)</span>
                    <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded text-[10px]">Patient</span>
                  </button>
                  <button
                    onClick={() => handleRoleSwitch('doctor')}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span>Dr. Sarah Smith</span>
                    <span className="bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded text-[10px]">Doctor</span>
                  </button>
                  <button
                    onClick={() => handleRoleSwitch('admin')}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span>Hospital Admin</span>
                    <span className="bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded text-[10px]">Admin</span>
                  </button>
                </div>
              )}
            </div>

            {/* Auth / Profile Button */}
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 text-sm font-medium text-slate-700"
                >
                  <div className="w-6 h-6 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold">
                    {user?.name?.[0] || 'U'}
                  </div>
                  <span className="truncate max-w-[100px]">{user?.name?.split(' ')[0]}</span>
                </Link>
                <button
                  onClick={logout}
                  className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-700 hover:text-brand-600 px-3 py-2"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-semibold text-white bg-gradient-to-r from-brand-600 to-tealbrand-600 hover:opacity-95 px-4 py-2 rounded-xl shadow-sm shadow-brand-500/20"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-brand-600 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Menu dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500">Quick Persona Switch:</span>
            <div className="flex gap-1">
              <button onClick={() => handleRoleSwitch('patient')} className="px-2 py-1 text-xs bg-slate-100 rounded">Patient</button>
              <button onClick={() => handleRoleSwitch('doctor')} className="px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded">Doctor</button>
              <button onClick={() => handleRoleSwitch('admin')} className="px-2 py-1 text-xs bg-purple-50 text-purple-700 rounded">Admin</button>
            </div>
          </div>
          <div className="space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Icon className="w-4 h-4 text-slate-400" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="pt-2 border-t border-slate-100">
            {isAuthenticated ? (
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-800">Signed in as {user.name}</span>
                <button
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="text-xs text-rose-600 font-semibold"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 border border-slate-200 rounded-lg text-sm font-medium"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 bg-brand-600 text-white rounded-lg text-sm font-medium"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
