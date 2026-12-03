import React, { useState } from 'react';
import { Award, CheckCircle2, Download, Eye, LockKeyhole, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { StudentProfile } from '../types';
import { generateCertificatePDF } from '../utils/certificatePdf';

const CERTIFICATE_THRESHOLD = 70;

const CertificateArtwork: React.FC<{ student: StudentProfile; draft?: boolean }> = ({ student, draft = false }) => {
  const score = Math.max(0, Math.min(100, Number(student.placementReadinessScore) || 0));
  const interviewScore = Math.round((Number(student.metrics.communication || 0) + Number(student.metrics.techInterview || 0) + Number(student.metrics.hrInterview || 0)) / 3);
  return <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border-[7px] border-double border-indigo-200 bg-gradient-to-br from-white via-indigo-50/40 to-blue-50/70 p-6 text-center shadow-xl dark:border-indigo-900/60 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900 sm:p-10">
    <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full border-[28px] border-indigo-100/50 dark:border-indigo-900/20" />
    <div className="relative flex justify-center"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-lg"><Award className="h-8 w-8" /></div></div>
    <div className="relative mt-5">
      <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">Certificate of Placement Readiness</span>
      <h2 className="mt-2 font-serif text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">TalentEdge 40-Day Placement Accelerator</h2>
      <p className="mt-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400">Placement Readiness Program</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Presented by the TalentEdge Training Program</p>
    </div>
    <div className="relative py-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">This certificate is awarded to</p>
      <p className="mt-1 inline-block border-b-2 border-indigo-500 px-8 pb-1 text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">{student.name || 'Student name'}</p>
      <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">Roll No: {student.rollNo || '—'} · {student.college || 'College'}</p>
    </div>
    <p className="relative mx-auto max-w-3xl font-serif text-sm leading-relaxed text-slate-600 dark:text-slate-300">
      for meeting the minimum placement readiness qualification score of {CERTIFICATE_THRESHOLD}% in the TalentEdge placement readiness program.
    </p>
    <p className="relative mt-3 text-lg font-extrabold text-indigo-600 dark:text-indigo-400">Placement readiness score: {Math.round(score)}%</p>
    <div className="relative mt-5 flex flex-wrap items-center justify-center gap-2">
      {[
        ['Coding & DSA', student.metrics.coding],
        ['Aptitude', student.metrics.aptitude],
        ['Interview skills', interviewScore],
      ].map(([label, value]) => <span key={String(label)} className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm dark:bg-slate-800/80 dark:text-slate-200"><CheckCircle2 className="h-3.5 w-3.5 text-indigo-500"/>{label}: {Math.round(Number(value) || 0)}%</span>)}
    </div>
    <div className="relative mx-auto mt-8 grid max-w-xl grid-cols-2 gap-6 text-center text-xs">
      <div className="space-y-1"><div className="border-b border-slate-400 pb-1 font-semibold text-slate-700 dark:text-slate-200">TalentEdge</div><p className="text-[10px] font-bold uppercase text-slate-400">Training Program</p></div>
      <div className="space-y-1"><div className="border-b border-slate-400 pb-1 font-semibold text-slate-700 dark:text-slate-200">{student.college || 'College'}</div><p className="text-[10px] font-bold uppercase text-slate-400">Placement Cell</p></div>
    </div>
    <div className="relative mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[10px] text-slate-400 dark:border-slate-700"><span>TalentEdge · Placement Accelerator</span><span>{draft ? 'DRAFT PREVIEW · NOT YET EARNED' : `Issued ${new Date().toLocaleDateString('en-IN')}`}</span></div>
    {draft && <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"><span className="rotate-[-24deg] whitespace-nowrap border-y-4 border-rose-500/60 bg-white/65 px-10 py-3 text-3xl font-black tracking-[0.18em] text-rose-600/70 shadow-sm sm:text-5xl">DRAFT PREVIEW</span></div>}
  </div>;
};

interface CertificateModalProps {
  student: StudentProfile;
  onClose?: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({ student }) => {
  const [previewOpen, setPreviewOpen] = useState(false);
  const readinessScore = Math.max(0, Math.min(100, Number(student.placementReadinessScore) || 0));
  const qualified = Number.isFinite(Number(student.placementReadinessScore)) && Number(student.placementReadinessScore) >= CERTIFICATE_THRESHOLD;
  const pointsToQualify = Math.max(0, CERTIFICATE_THRESHOLD - Math.floor(readinessScore));

  const celebrate = () => {
    try { confetti({ particleCount: 100, spread: 75, origin: { y: 0.55 } }); } catch {}
  };

  return <div className="space-y-6 animate-fadeIn">
    <section className={`flex flex-col justify-between gap-5 rounded-2xl border p-5 shadow-sm sm:flex-row sm:items-center sm:p-6 ${qualified ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/20' : 'border-indigo-100 bg-white dark:border-slate-800 dark:bg-slate-900'}`}>
      <div className="min-w-0">
        <span className={`mb-2 inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-bold ${qualified ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'}`}>
          {qualified ? <Award className="h-3.5 w-3.5"/> : <LockKeyhole className="h-3.5 w-3.5"/>}
          {qualified ? 'Certificate earned' : 'Certificate locked'}
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Placement Readiness Certificate</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">A certificate is unlocked when your placement readiness score reaches {CERTIFICATE_THRESHOLD}%.</p>
        {!qualified && <div className="mt-4 max-w-xl"><div className="mb-1 flex justify-between text-xs font-semibold"><span className="text-slate-600 dark:text-slate-300">Your readiness score</span><span className="text-indigo-700 dark:text-indigo-300">{Math.round(readinessScore)}% / {CERTIFICATE_THRESHOLD}%</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all" style={{ width: `${Math.min(100, readinessScore / CERTIFICATE_THRESHOLD * 100)}%` }}/></div><p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{pointsToQualify} more percentage points to qualify.</p></div>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {!qualified && <button onClick={() => setPreviewOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"><Eye className="h-4 w-4"/>Preview certificate</button>}
        {qualified ? <><button onClick={celebrate} className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 shadow-sm hover:bg-emerald-50 dark:bg-slate-900 dark:text-emerald-300">Celebrate</button><button onClick={() => generateCertificatePDF(student)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-md hover:bg-indigo-700"><Download className="h-4 w-4"/>Download certificate</button></> : <span className="inline-flex items-center gap-2 self-center rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400"><LockKeyhole className="h-4 w-4"/>Download unlocks at 70%</span>}
      </div>
    </section>

    <div className="relative">
      <div aria-hidden={!qualified} className={qualified ? '' : 'pointer-events-none select-none blur-[5px] opacity-50'}><CertificateArtwork student={student}/></div>
      {!qualified && <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-white/35 p-5 dark:bg-slate-950/35"><div className="max-w-sm rounded-2xl border border-white/80 bg-white/95 p-6 text-center shadow-2xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"><LockKeyhole className="h-5 w-5"/></div><h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">Your certificate is waiting</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Reach {CERTIFICATE_THRESHOLD}% placement readiness to unlock the clear certificate and PDF download.</p><button onClick={() => setPreviewOpen(true)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"><Eye className="h-4 w-4"/>See a draft preview</button></div></div>}
    </div>

    {previewOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreviewOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="certificate-preview-title" className="flex max-h-[96vh] w-full max-w-6xl flex-col overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl dark:bg-slate-900 sm:p-6"><header className="mb-4 flex items-center justify-between gap-3"><div><span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-800"><Eye className="h-3 w-3"/>Preview only</span><h2 id="certificate-preview-title" className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">Your future certificate</h2><p className="text-xs text-slate-500">This is a draft design. It is not an earned or downloadable certificate.</p></div><button aria-label="Close certificate preview" onClick={() => setPreviewOpen(false)} className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><X className="h-5 w-5"/></button></header><CertificateArtwork student={student} draft/></section></div>}
  </div>;
};
