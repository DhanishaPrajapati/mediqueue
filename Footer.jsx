import React from 'react';
import { Activity, ShieldCheck, Heart, Mail, Phone, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-12 pb-8 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          {/* Brand & Purpose */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white font-bold">
                <Activity className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">MediQueue</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Smart healthcare appointment scheduling, live queue tracking, and diagnostic test routing prototype.
            </p>
            <div className="flex items-center gap-2 text-xs text-sky-400 bg-sky-950/60 p-2.5 rounded-lg border border-sky-800/40">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>College Prototype Project • Non-diagnostic administrative workflow only.</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Patient Portal</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/find-doctor" className="hover:text-brand-400 transition-colors">Find a Doctor</Link></li>
              <li><Link to="/appointments" className="hover:text-brand-400 transition-colors">Book Appointment</Link></li>
              <li><Link to="/live-queue" className="hover:text-brand-400 transition-colors">Live Queue Tracker</Link></li>
              <li><Link to="/upload-report" className="hover:text-brand-400 transition-colors">AI Report Test Extraction</Link></li>
              <li><Link to="/dashboard" className="hover:text-brand-400 transition-colors">Patient Dashboard</Link></li>
            </ul>
          </div>

          {/* Clinical Portals */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Clinical Portals</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/doctor" className="hover:text-brand-400 transition-colors">Doctor Queue Manager</Link></li>
              <li><Link to="/admin" className="hover:text-brand-400 transition-colors">Hospital Admin Dashboard</Link></li>
              <li><span className="text-slate-500">Wait-time Prediction Engine v1.0</span></li>
              <li><span className="text-slate-500">Multi-Department Lab Booking</span></li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Demo Center</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-500" />
                <span>Metropolis Health Complex, Wing B</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-500" />
                <span>+1 (555) 019-2834</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-500" />
                <span>contact@mediqueue.test</span>
              </li>
            </ul>
          </div>

        </div>

        <div className="pt-8 border-t border-slate-800 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} MediQueue Prototype. Built for academic demonstration & clinical engineering showcase.</p>
          <div className="flex items-center gap-1 text-slate-400">
            <span>Built with care for patients & clinicians</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
          </div>
        </div>
      </div>
    </footer>
  );
}
