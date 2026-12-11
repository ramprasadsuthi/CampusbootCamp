import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  ArrowLeft,
  BarChart3,
  TrendingUp,
  Award,
  Brain,
  Code2,
  Target,
  ArrowRight,
  LoaderCircle,
  Search,
  Users,
} from 'lucide-react';
import { fetchAnalyticsDashboard, fetchBatchAnalyticsTrend, BatchAnalyticsTrendPoint, AnalyticsDashboardData } from '../services/api';
import { BatchInfo, StudentProfile } from '../types';

interface AnalyticsDashboardProps {
  student: StudentProfile;
  isCollegeAdmin?: boolean;
  isStudent?: boolean;
  onOpenAssessments?: () => void;
  students?: StudentProfile[];
  batches?: BatchInfo[];
  atRiskBelow?: number;
  tierOneAtOrAbove?: number;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = (props) => {
  if (props.isCollegeAdmin) return <InstitutionalAnalytics students={props.students || []} batches={props.batches || []} atRiskBelow={props.atRiskBelow ?? 65} tierOneAtOrAbove={props.tierOneAtOrAbove ?? 80} onOpenAssessments={props.onOpenAssessments} />;
  return <IndividualStudentAnalytics {...props} isCollegeAdmin={false} />;
};

const IndividualStudentAnalytics: React.FC<AnalyticsDashboardProps> = ({ student, isCollegeAdmin = false, isStudent = false, onOpenAssessments }) => {
  const [analytics, setAnalytics] = useState<AnalyticsDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!student.id) { setAnalytics(null); setLoading(false); return; }
    let active = true;
    setLoading(true);
    setError('');
    fetchAnalyticsDashboard(student.id)
      .then((result) => { if (active) setAnalytics(result); })
      .catch((cause) => { if (active) { setAnalytics(null); setError(cause instanceof Error ? cause.message : 'Could not load analytics.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [student.id]);

  const skillRadar = useMemo(() => analytics ? [
    { subject: 'Coding DSA', student: analytics.metrics.coding, fullMark: 100 },
    { subject: 'Aptitude', student: analytics.metrics.aptitude, fullMark: 100 },
    { subject: 'Reasoning', student: analytics.metrics.reasoning, fullMark: 100 },
    { subject: 'SQL / DB', student: analytics.metrics.sql, fullMark: 100 },
    { subject: 'CS Core', student: analytics.metrics.csFundamentals, fullMark: 100 },
    { subject: 'Verbal', student: analytics.metrics.communication, fullMark: 100 },
    { subject: 'Tech Interview', student: analytics.metrics.techInterview, fullMark: 100 },
    { subject: 'HR STAR', student: analytics.metrics.hrInterview, fullMark: 100 },
  ] : [], [analytics]);
  const nextSkillFocus = useMemo(() => {
    if (!analytics) return null;
    return [
      { label: 'Coding & DSA', score: analytics.metrics.coding },
      { label: 'Aptitude & Math', score: analytics.metrics.aptitude },
      { label: 'Reasoning Logic', score: analytics.metrics.reasoning },
      { label: 'SQL & Database', score: analytics.metrics.sql },
      { label: 'CS Fundamentals', score: analytics.metrics.csFundamentals },
      { label: 'Communication', score: analytics.metrics.communication },
      { label: 'Technical Interview', score: analytics.metrics.techInterview },
      { label: 'HR Interview (STAR)', score: analytics.metrics.hrInterview },
    ].sort((left, right) => left.score - right.score)[0];
  }, [analytics]);

  if (loading) return <div role="status" className="flex min-h-64 items-center justify-center gap-2 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" />Loading saved analytics…</div>;
  if (error) return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">{error}</div>;
  if (!analytics) return <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">Analytics will appear when a student profile is available.</div>;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-2">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{isCollegeAdmin ? 'Individual Student Analytics' : isStudent ? 'Your Learning Analytics' : 'Individual Student Analytics'}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Placement Readiness & Performance Telemetry
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Deep visual intelligence across all 40 bootcamp days, topic mastery distributions, and skill radar mapping.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900/60 text-right">
            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold uppercase block">
              Readiness Score
            </span>
            <span className="text-xl font-extrabold text-indigo-900 dark:text-indigo-100">
              {analytics.readinessScore}%
            </span>
          </div>
        </div>
      </div>

      {/* Row 1: 40-Day Progression Area Chart & Skill Radar (2 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 40-Day Progress Line Chart (7 Cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <span>Saved Assessment Scores vs Batch Benchmark</span>
              </h2>
              <p className="text-xs text-slate-500">
                Shows submitted assessment attempts and the average score for this student’s batch.
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {analytics.trend.length ? <AreaChart data={analytics.trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="codingGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="studentScore"
                  name="Student Score"
                  stroke="#4F46E5"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#scoreGradient)"
                />
                <Area
                  type="monotone"
                  dataKey="codingScore"
                  name="Coding Mastery"
                  stroke="#10B981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#codingGradient)"
                />
                <Line
                  type="monotone"
                  dataKey="benchmark"
                  name="Drive Benchmark"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </AreaChart> : <div className="flex h-full items-center justify-center text-center text-xs text-slate-500">No saved assessment attempts yet.</div>}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Competency Radar Chart (5 Cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Brain className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <span>Multi-Skill Competency Radar</span>
              </h2>
              <p className="text-xs text-slate-500">Saved skill scores from the student profile</p>
            </div>
          </div>

          <div className="h-72 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={skillRadar} margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                <PolarGrid stroke="#cbd5e1" opacity={0.5} />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748B' }} />
                <PolarRadiusAxis domain={[0, 100]} angle={30} tick={{ fontSize: 9 }} />
                <Radar
                  name="Student"
                  dataKey="student"
                  stroke="#4F46E5"
                  fill="#4F46E5"
                  fillOpacity={0.4}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Topic performance and role-appropriate next insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Topic Performance Bar Chart */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Code2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <span>Domain-Wise Topic Performance vs Target Benchmarks</span>
              </h2>
              <p className="text-xs text-slate-500">
                Average score for each topic in submitted assessments; 70% is the current pass threshold.
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {analytics.topics.length ? <BarChart data={analytics.topics} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
                <XAxis dataKey="topic" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '5px' }} />
                <Bar dataKey="score" name="Student Score" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="target" name="Pass Threshold" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
              </BarChart> : <div className="flex h-full items-center justify-center text-center text-xs text-slate-500">Topic scores appear after an assessment with saved results.</div>}
            </ResponsiveContainer>
          </div>
        </div>

        {isCollegeAdmin ? <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-500" />
                <span>Batch Readiness Distribution</span>
              </h2>
              <p className="text-xs text-slate-500">{analytics.batchStudentCount ?? 0} active students in this batch</p>
            </div>
          </div>

          <div className="h-60 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.distribution || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  label={({ name, percent }) => `${name.split(' ')[0]} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {(analytics.distribution || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 pt-1">
            {(analytics.distribution || []).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-slate-900 dark:text-white">{item.value} Students</span>
              </div>
            ))}
          </div>
        </div> : <section className="lg:col-span-4 flex flex-col rounded-3xl border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/60 to-sky-50/70 p-6 shadow-xs dark:border-indigo-900/60 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"><Target className="h-5 w-5" /></span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{isStudent ? 'Your Next Skill Focus' : 'Individual Skill Focus'}</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">A personal milestone based on your current skill scores.</p>
            </div>
          </div>
          {nextSkillFocus && <>
            <div className="mt-6 flex items-end justify-between gap-3">
              <div><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">Focus area</p><h3 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">{nextSkillFocus.label}</h3></div>
              <p className="shrink-0 text-3xl font-black tracking-tight text-indigo-700 dark:text-indigo-300">{nextSkillFocus.score}<span className="text-base">%</span></p>
            </div>
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold"><span className="text-slate-500 dark:text-slate-400">Current score</span><span className="text-slate-700 dark:text-slate-200">Next milestone: {analytics.skillMilestonePercent ?? 80}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-500 transition-all" style={{ width: `${Math.min(100, nextSkillFocus.score / (analytics.skillMilestonePercent ?? 80) * 100)}%` }} /></div>
            </div>
            <p className="mt-4 rounded-xl border border-indigo-100 bg-white/80 p-3 text-xs leading-5 text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
              {nextSkillFocus.score < (analytics.skillMilestonePercent ?? 80)
                ? `Build ${Math.ceil((analytics.skillMilestonePercent ?? 80) - nextSkillFocus.score)} more points in ${nextSkillFocus.label} to reach your next skill milestone.`
                : `All skill areas meet the ${analytics.skillMilestonePercent ?? 80}% milestone. Keep practicing ${nextSkillFocus.label} to strengthen consistency.`}
            </p>
          </>}
          <button type="button" onClick={onOpenAssessments} className="mt-auto inline-flex items-center gap-2 self-start pt-5 text-xs font-bold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-200">
            {isStudent ? 'Review your assessments' : 'View assessment plan'} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>}
      </div>
    </div>
  );
};

interface InstitutionalAnalyticsProps {
  students: StudentProfile[];
  batches: BatchInfo[];
  atRiskBelow: number;
  tierOneAtOrAbove: number;
  onOpenAssessments?: () => void;
}

const skillFields = [
  ['coding', 'Coding & DSA'], ['aptitude', 'Aptitude'], ['reasoning', 'Reasoning'], ['sql', 'SQL & Database'],
  ['csFundamentals', 'CS Fundamentals'], ['communication', 'Communication'], ['techInterview', 'Technical interview'], ['hrInterview', 'HR interview'],
] as const;

const scoreValue = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;
const formatScore = (value: number) => `${Math.round(value)}%`;

const InstitutionalAnalytics: React.FC<InstitutionalAnalyticsProps> = ({ students, batches, atRiskBelow, tierOneAtOrAbove, onOpenAssessments }) => {
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [trend, setTrend] = useState<BatchAnalyticsTrendPoint[]>([]);
  const [trendError, setTrendError] = useState('');
  useEffect(() => { let active = true; fetchBatchAnalyticsTrend().then((rows) => { if (active) setTrend(rows); }).catch((error) => { if (active) setTrendError(error instanceof Error ? error.message : 'Could not load batch trends.'); }); return () => { active = false; }; }, []);
  const batchStats = useMemo(() => batches.map((batch) => {
    const members = students.filter((student) => student.batchId === batch.id);
    const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
    return {
      batch,
      students: members,
      count: members.length,
      readiness: average(members.map((student) => scoreValue(student.placementReadinessScore))),
      attendance: average(members.map((student) => scoreValue(student.attendancePercent))),
      progress: average(members.map((student) => scoreValue(student.overallProgressPercent))),
      atRisk: members.filter((student) => scoreValue(student.placementReadinessScore) < atRiskBelow).length,
      ready: members.filter((student) => scoreValue(student.placementReadinessScore) >= tierOneAtOrAbove).length,
      skills: Object.fromEntries(skillFields.map(([key]) => [key, average(members.map((student) => scoreValue(student.metrics?.[key])))])) as Record<(typeof skillFields)[number][0], number>,
    };
  }).sort((a, b) => b.readiness - a.readiness), [batches, students, atRiskBelow, tierOneAtOrAbove]);
  const activeBatchStats = batchStats.find((entry) => entry.batch.id === selectedBatchId) || null;
  const selectedStudent = activeBatchStats?.students.find((entry) => entry.id === selectedStudentId) || null;
  const visibleStudents = (activeBatchStats?.students || []).filter((entry) => `${entry.name} ${entry.email} ${entry.rollNo || ''}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => scoreValue(a.placementReadinessScore) - scoreValue(b.placementReadinessScore));
  const totalStudents = students.length;
  const averageReadiness = totalStudents ? students.reduce((sum, entry) => sum + scoreValue(entry.placementReadinessScore), 0) / totalStudents : 0;
  const atRiskCount = students.filter((entry) => scoreValue(entry.placementReadinessScore) < atRiskBelow).length;
  const averageAttendance = totalStudents ? students.reduce((sum, entry) => sum + scoreValue(entry.attendancePercent), 0) / totalStudents : 0;
  const trendBatches = useMemo(() => batchStats.filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count).slice(0, 5), [batchStats]);
  const trendSeries = useMemo(() => {
    const weekMap = new Map<string, Record<string, string | number>>();
    const series = trendBatches.map((entry, index) => ({ batch: entry.batch, key: `series_${index}`, color: ['#4f46e5', '#10b981', '#f59e0b', '#e11d48', '#0ea5e9'][index] }));
    for (const point of trend) {
      const seriesItem = series.find((item) => item.batch.id === point.batchId);
      if (!seriesItem) continue;
      const item = weekMap.get(point.weekStart) || { weekStart: point.weekStart, week: point.weekStart.slice(5) };
      item[seriesItem.key] = Math.round(point.averageScore);
      weekMap.set(point.weekStart, item);
    }
    return { series, points: [...weekMap.values()].sort((a, b) => String(a.weekStart).localeCompare(String(b.weekStart))) };
  }, [trend, trendBatches]);

  if (selectedStudent && activeBatchStats) return <div className="space-y-4">
    <button type="button" onClick={() => setSelectedStudentId(null)} className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300"><ArrowLeft className="h-4 w-4"/>Back to {activeBatchStats.batch.name}</button>
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"><p className="text-xs font-semibold text-slate-500">{activeBatchStats.batch.name} <span className="px-1">/</span> Student detail</p><p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{selectedStudent.name}</p></div>
    <IndividualStudentAnalytics student={selectedStudent} isCollegeAdmin onOpenAssessments={onOpenAssessments}/>
  </div>;

  if (activeBatchStats) return <div className="space-y-6 animate-fadeIn">
    <button type="button" onClick={() => { setSelectedBatchId(null); setQuery(''); }} className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300"><ArrowLeft className="h-4 w-4"/>All batches</button>
    <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"><div><p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Batch performance</p><h1 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{activeBatchStats.batch.name}</h1><p className="mt-1 text-sm text-slate-500">Cohort readiness, skill profile and student level progress.</p></div><span className="rounded-xl bg-indigo-50 px-4 py-2 text-right dark:bg-indigo-950/50"><span className="block text-[10px] font-bold uppercase text-indigo-600">Average readiness</span><span className="text-2xl font-extrabold text-indigo-900 dark:text-indigo-100">{formatScore(activeBatchStats.readiness)}</span></span></section>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[
        ['Active students', String(activeBatchStats.count), `${activeBatchStats.ready} at or above ${tierOneAtOrAbove}%`],
        ['Students needing support', String(activeBatchStats.atRisk), `Below ${atRiskBelow}% readiness`],
        ['Average attendance', formatScore(activeBatchStats.attendance), 'Across active students'],
        ['Average curriculum progress', formatScore(activeBatchStats.progress), 'Completed curriculum days'],
      ].map(([label, value, hint]) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{activeBatchStats.count ? value : label === 'Active students' ? '0' : '—'}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></article>)}
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"><div className="mb-4"><h2 className="font-bold text-slate-900 dark:text-white">Cohort skill profile</h2><p className="mt-1 text-xs text-slate-500">Average saved skill scores for active students in this batch.</p></div><div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">{skillFields.map(([key, label]) => { const value = activeBatchStats.skills[key]; return <div key={key}><div className="mb-1.5 flex justify-between text-xs"><span className="font-medium text-slate-600 dark:text-slate-300">{label}</span><span className="font-bold text-slate-900 dark:text-white">{formatScore(value)}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(0, Math.min(100, value))}%` }}/></div></div>; })}</div></section>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"><header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800"><div><h2 className="font-bold text-slate-900 dark:text-white">Student performance</h2><p className="mt-1 text-xs text-slate-500">Select a student to open their assessment trend, topic scores and skill metrics.</p></div><label className="relative block w-full sm:w-64"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search students" aria-label="Search students in batch" className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"/></label></header>
      {visibleStudents.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-800/60"><tr><th className="px-5 py-3">Student</th><th className="px-4 py-3">Readiness</th><th className="px-4 py-3">Attendance</th><th className="px-4 py-3">Curriculum</th><th className="px-5 py-3 text-right">Details</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{visibleStudents.map((entry) => <tr key={entry.id} className="hover:bg-indigo-50/40 dark:hover:bg-slate-800/40"><td className="px-5 py-3"><p className="font-semibold text-slate-900 dark:text-white">{entry.name}</p><p className="text-xs text-slate-500">{entry.rollNo || entry.email}</p></td><td className="px-4 py-3"><span className={`font-bold ${scoreValue(entry.placementReadinessScore) < atRiskBelow ? 'text-rose-600' : 'text-slate-800 dark:text-slate-200'}`}>{formatScore(scoreValue(entry.placementReadinessScore))}</span>{scoreValue(entry.placementReadinessScore) < atRiskBelow && <span className="ml-2 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">Needs support</span>}</td><td className="px-4 py-3 text-slate-600 dark:text-slate-300">{formatScore(scoreValue(entry.attendancePercent))}</td><td className="px-4 py-3 text-slate-600 dark:text-slate-300">{formatScore(scoreValue(entry.overallProgressPercent))}</td><td className="px-5 py-3 text-right"><button type="button" onClick={() => setSelectedStudentId(entry.id)} className="font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-300">View metrics</button></td></tr>)}</tbody></table></div> : <p className="p-8 text-center text-sm text-slate-500">{query ? 'No students match this search.' : 'No active students are assigned to this batch.'}</p>}
    </section>
  </div>;

  return <div className="space-y-6 animate-fadeIn">
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"><div><span className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"><BarChart3 className="h-3.5 w-3.5"/>Institutional analytics</span><h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Batch performance overview</h1><p className="mt-1 text-sm text-slate-500">Compare readiness across cohorts, then open a batch to review each student.</p></div><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300"><Users className="h-6 w-6"/></div></section>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[
      ['Active students', String(totalStudents), `Across ${batches.length} active batches`],
    ['Average readiness', totalStudents ? formatScore(averageReadiness) : '—', `Target ready: ${tierOneAtOrAbove}%`],
      ['Students needing support', String(atRiskCount), `Below ${atRiskBelow}% readiness`],
    ['Average attendance', totalStudents ? formatScore(averageAttendance) : '—', 'Across active students'],
    ].map(([label, value, hint]) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></article>)}</div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"><div className="mb-4"><h2 className="font-bold text-slate-900 dark:text-white">Batch readiness comparison</h2><p className="mt-1 text-xs text-slate-500">Average readiness for active students. Select a batch to see its skill profile and student level metrics.</p></div>
      {batchStats.length ? <div className="space-y-3">{batchStats.map((entry) => <button key={entry.batch.id} type="button" onClick={() => setSelectedBatchId(entry.batch.id)} className="grid w-full items-center gap-3 rounded-xl border border-slate-100 p-4 text-left transition hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-slate-800 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/20 md:grid-cols-[minmax(140px,1.2fr)_2fr_auto_auto_auto]"><span><span className="block font-bold text-slate-900 dark:text-white">{entry.batch.name}</span><span className="text-xs text-slate-500">{entry.count} active students</span></span><span className="flex items-center gap-3"><span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><span className="block h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(0, Math.min(100, entry.readiness))}%` }}/></span><span className="w-12 text-right text-sm font-bold text-slate-800 dark:text-slate-200">{entry.count ? formatScore(entry.readiness) : '—'}</span></span><span className="text-xs text-slate-500">{entry.count ? `${entry.atRisk} at risk` : 'No student data'}</span><span className="text-xs text-slate-500">Attendance {entry.count ? formatScore(entry.attendance) : '—'}</span><span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">View batch →</span></button>)}</div> : <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500 dark:bg-slate-800/50">No active batches are available.</p>}
    </section>
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"><div className="mb-4"><h2 className="font-bold text-slate-900 dark:text-white">Assessment performance over time</h2><p className="mt-1 text-xs text-slate-500">Weekly average submitted assessment scores for the five largest active batches · last 12 weeks.</p></div>{trendError ? <p role="status" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">{trendError}</p> : trendSeries.points.length ? <><div className="h-64"><ResponsiveContainer width="100%" height="100%"><LineChart data={trendSeries.points} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0"/><XAxis dataKey="week" tick={{ fontSize: 10 }}/><YAxis domain={[0, 100]} tick={{ fontSize: 10 }}/><Tooltip formatter={(value: number) => [`${value}%`, 'Average score']} labelFormatter={(label) => `Week of ${label}`}/><Legend wrapperStyle={{ fontSize: '10px' }}/>{trendSeries.series.map((item) => <Line key={item.key} type="monotone" dataKey={item.key} name={item.batch.name} stroke={item.color} strokeWidth={2.5} connectNulls dot={{ r: 3 }}/>)}</LineChart></ResponsiveContainer></div><p className="text-[10px] text-slate-400">Weekly score is based on submitted attempts; weeks without submissions have no point.</p></> : <p className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-center text-sm text-slate-500 dark:bg-slate-800/50">No submitted assessment scores in the last 12 weeks.</p>}</section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"><div className="mb-4"><h2 className="font-bold text-slate-900 dark:text-white">Batch skill heatmap</h2><p className="mt-1 text-xs text-slate-500">Average saved student skill scores. Select a batch row to open its detail.</p></div>{batchStats.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] border-separate border-spacing-1 text-center text-[10px]"><thead><tr><th className="px-2 py-2 text-left text-slate-500">Batch</th>{skillFields.map(([key, label]) => <th key={key} className="max-w-16 px-1 py-2 font-semibold text-slate-500" title={label}>{label.replace(' & ', ' / ').replace('Technical interview', 'Tech interview').replace('CS Fundamentals', 'CS core')}</th>)}</tr></thead><tbody>{batchStats.map((entry) => <tr key={entry.batch.id}><th className="whitespace-nowrap px-2 py-2 text-left"><button type="button" onClick={() => setSelectedBatchId(entry.batch.id)} className="max-w-28 truncate font-bold text-indigo-700 hover:underline dark:text-indigo-300">{entry.batch.name}</button></th>{skillFields.map(([key, label]) => { const value = entry.skills[key]; const tone = !entry.count ? 'bg-slate-100 text-slate-400 dark:bg-slate-800' : value >= 80 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200' : value >= 65 ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200' : value >= 50 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200'; return <td key={key} title={`${entry.batch.name} · ${label}: ${entry.count ? formatScore(value) : 'No student data'}`} className={`rounded-md px-1.5 py-2 font-bold ${tone}`}>{entry.count ? Math.round(value) : '—'}</td>; })}</tr>)}</tbody></table></div> : <p className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-center text-sm text-slate-500 dark:bg-slate-800/50">Create a batch to see its skill profile.</p>}<div className="mt-4 flex flex-wrap gap-3 text-[10px] text-slate-500"><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-rose-300"/>Below 50</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-amber-300"/>50–64</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-sky-300"/>65–79</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-emerald-300"/>80+</span></div></section>
    </div>
  </div>;
};
