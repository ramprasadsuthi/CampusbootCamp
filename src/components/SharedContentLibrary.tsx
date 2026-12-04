import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, BookOpen, Check, FileText, Link2, Plus, Search, X } from 'lucide-react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { BOOTCAMP_PHASES, CURRICULUM_40_DAYS } from '../data/curriculumData';
import {
  applySharedContent, createSharedContentDraft, getPlatformWorkspaces, getSharedContentApplications,
  getSharedContentRollout, getSharedContentVersion, getSharedContentVersions, publishSharedContent,
  rollbackSharedContent, saveSharedContentDraft, SharedContentApplication, SharedContentRollout,
  SharedContentVersion, SharedMaterialDraft, PlatformWorkspace,
} from '../services/platformAdmin';

type MaterialForm = { dayNumber: number; title: string; materialType: 'video' | 'text' | 'pdf'; contentUrl: string; contentText: string; contentFormat: 'markdown' | 'html'; isRequired: boolean };
const newMaterialForm = (dayNumber = 1): MaterialForm => ({ dayNumber, title: '', materialType: 'text', contentUrl: '', contentText: '', contentFormat: 'markdown', isRequired: true });
const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10';
const isDirectVideo = (source: string) => {
  try { return /\.(mp4|webm|ogg)$/i.test(new URL(source).pathname); } catch { return false; }
};
const embeddedVideoUrl = (source: string) => {
  try {
    const url = new URL(source);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) {
      const id = url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts)\/([^/]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = url.pathname.split('/').filter(Boolean).pop();
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
    return null;
  } catch { return null; }
};
const embeddedPdfUrl = (source: string) => {
  try {
    const url = new URL(source);
    const host = url.hostname.toLowerCase();
    if (host !== 'drive.google.com' && host !== 'docs.google.com') return `${source}#toolbar=0&navpanes=0&scrollbar=0`;
    const match = url.pathname.match(/\/(file|document|presentation|spreadsheets)\/d\/([^/]+)/i);
    const fileId = match?.[2] || url.searchParams.get('id');
    if (!fileId) return source;
    const preview = host === 'docs.google.com' && match
      ? new URL(`https://docs.google.com/${match[1].toLowerCase()}/d/${encodeURIComponent(fileId)}/preview`)
      : new URL(`https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`);
    if (host === 'drive.google.com') preview.searchParams.set('rm', 'minimal');
    for (const key of ['resourcekey', 'authuser']) {
      const value = url.searchParams.get(key);
      if (value) preview.searchParams.set(key, value);
    }
    return preview.toString();
  } catch { return source; }
};
const isGoogleHostedPdf = (source: string) => {
  try { const host = new URL(source).hostname.toLowerCase(); return host === 'drive.google.com' || host === 'docs.google.com'; } catch { return false; }
};
const renderPreviewHtml = (source: string, format: MaterialForm['contentFormat']) => DOMPurify.sanitize(format === 'html' ? source : marked.parse(source, { async: false, gfm: true, breaks: true }), {
  ALLOWED_TAGS: ['h1','h2','h3','h4','h5','h6','p','br','hr','strong','b','em','i','u','s','blockquote','ul','ol','li','pre','code','a','table','thead','tbody','tr','th','td','img','sup','sub','div','span'],
  ALLOWED_ATTR: ['href','title','target','rel','alt','src','width','height','colspan','rowspan','start'],
  ALLOW_DATA_ATTR: false,
  FORBID_TAGS: ['script','style','iframe','form','input','button','object','embed','svg','math','video','audio'],
  FORBID_ATTR: ['style','srcdoc','onerror','onclick','onload'],
});

export const SharedContentLibrary: React.FC = () => {
  const [view, setView] = useState<'author' | 'releases'>('author');
  const [authorTab, setAuthorTab] = useState<'materials' | 'assessments'>('materials');
  const [versions, setVersions] = useState<SharedContentVersion[]>([]);
  const [detail, setDetail] = useState<Awaited<ReturnType<typeof getSharedContentVersion>> | null>(null);
  const [selectedVersionId, setSelectedVersionId] = useState('');
  const [workspaces, setWorkspaces] = useState<PlatformWorkspace[]>([]);
  const [applications, setApplications] = useState<SharedContentApplication[]>([]);
  const [rollout, setRollout] = useState<SharedContentRollout | null>(null);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('');
  const [selectedDay, setSelectedDay] = useState(1);
  const [curriculumQuery, setCurriculumQuery] = useState('');
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [requiredFilter, setRequiredFilter] = useState('all');
  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [materialForm, setMaterialForm] = useState<MaterialForm>(newMaterialForm());
  const [editingMaterialId, setEditingMaterialId] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [editorDirty, setEditorDirty] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refreshVersions = async (selectId?: string) => {
    const rows = await getSharedContentVersions();
    setVersions(rows);
    const nextId = selectId || selectedVersionId || rows[0]?.id || '';
    if (nextId) setSelectedVersionId(nextId);
  };
  const refreshOperations = async () => {
    const [nextWorkspaces, nextApplications, nextRollout] = await Promise.all([
      getPlatformWorkspaces({ q: '', status: 'all' }), getSharedContentApplications(), getSharedContentRollout(),
    ]);
    setWorkspaces(nextWorkspaces); setApplications(nextApplications); setRollout(nextRollout);
  };

  useEffect(() => {
    let current = true;
    Promise.all([getSharedContentVersions(), getPlatformWorkspaces({ q: '', status: 'all' }), getSharedContentApplications(), getSharedContentRollout()])
      .then(([versionRows, workspaceRows, applicationRows, rolloutData]) => {
        if (!current) return;
        setVersions(versionRows); setWorkspaces(workspaceRows); setApplications(applicationRows); setRollout(rolloutData);
        if (versionRows.length) setSelectedVersionId(versionRows[0].id);
      })
      .catch((err) => { if (current) setError(err instanceof Error ? err.message : 'Could not load the shared content library.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  useEffect(() => {
    if (!selectedVersionId) { setDetail(null); return; }
    let current = true;
    setLoading(true); setError(''); setNotice(''); setEditorOpen(false); setSelectedMaterialId(''); setEditingMaterialId(''); setDirty(false);
    getSharedContentVersion(selectedVersionId)
      .then((next) => { if (current) setDetail(next); })
      .catch((err) => { if (current) setError(err instanceof Error ? err.message : 'Could not load this content version.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [selectedVersionId]);

  const editable = detail?.status === 'draft';
  const viewingPdf = materialForm.materialType === 'pdf' && (preview || !editable);
  const day = CURRICULUM_40_DAYS.find((item) => item.dayNumber === selectedDay);
  const dayMaterials = useMemo(() => (detail?.materials || []).filter((item) => item.dayNumber === selectedDay).sort((a, b) => a.position - b.position || a.title.localeCompare(b.title)), [detail?.materials, selectedDay]);
  const visibleMaterials = dayMaterials.filter((material) => {
    const text = `${material.title} ${material.contentText || ''}`.toLowerCase();
    return (!query || text.includes(query.toLowerCase()))
      && (typeFilter === 'all' || material.materialType === typeFilter)
      && (requiredFilter === 'all' || (requiredFilter === 'required') === material.isRequired);
  });
  const canReorder = !query && typeFilter === 'all' && requiredFilter === 'all';
  const selectedMaterial = (detail?.materials || []).find((material) => material.id === selectedMaterialId) || null;
  const phases = BOOTCAMP_PHASES;
  const releaseStatus = (status: string) => status === 'current' ? ['Current', 'bg-emerald-100 text-emerald-800'] : status === 'behind' ? ['Behind latest', 'bg-amber-100 text-amber-900'] : status === 'not_applied' ? ['Not applied', 'bg-rose-100 text-rose-800'] : status === 'excluded' ? ['Excluded', 'bg-slate-100 text-slate-600'] : ['No release', 'bg-slate-100 text-slate-600'];

  const chooseVersion = (id: string) => {
    if ((dirty || editorDirty) && !window.confirm('Discard unsaved changes and open another version?')) return;
    setSelectedVersionId(id);
  };
  const newDraft = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      const created = await createSharedContentDraft();
      await refreshVersions(created.id);
      setView('author'); setNotice(`Draft version ${created.versionNumber} created from the latest published package.`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not create a content draft.'); }
    finally { setBusy(false); }
  };
  const saveDraft = async () => {
    if (!detail || !editable) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await saveSharedContentDraft(detail.id, { title: detail.title, materials: detail.materials, enabledAssessmentIds: detail.enabledAssessmentIds });
      const [saved, rows] = await Promise.all([getSharedContentVersion(detail.id), getSharedContentVersions()]);
      setDetail(saved); setVersions(rows); setDirty(false); setNotice('Draft saved. Colleges will receive it only after it is published and applied.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save this content draft.'); }
    finally { setBusy(false); }
  };
  const publish = async () => {
    if (!detail || !editable) return;
    const reason = window.prompt(`Reason for publishing version ${detail.versionNumber} (required):`) || '';
    if (reason.trim().length < 5) { setError('Enter a reason of at least five characters.'); return; }
    const readinessSummary = `${totalMaterials} learning materials and ${includedAssessments} assessment templates are included. ${emptyDays} of 40 days currently have no materials. Review the day coverage before publishing.`;
    if (!window.confirm(`Review release before publishing\n\n${readinessSummary}\n\nPublished versions are immutable and must be applied to colleges separately. Continue?`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await saveSharedContentDraft(detail.id, { title: detail.title, materials: detail.materials, enabledAssessmentIds: detail.enabledAssessmentIds });
      await publishSharedContent(detail.id, reason);
      const [saved, rows, nextRollout] = await Promise.all([getSharedContentVersion(detail.id), getSharedContentVersions(), getSharedContentRollout()]);
      setDetail(saved); setVersions(rows); setRollout(nextRollout); setDirty(false); setNotice(`Version ${detail.versionNumber} published. Apply it to each college that should receive this release.`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not publish this content version.'); }
    finally { setBusy(false); }
  };
  const apply = async () => {
    if (!detail || detail.status !== 'published' || !selectedWorkspaceId) return;
    const workspace = workspaces.find((item) => item.id === selectedWorkspaceId);
    const reason = window.prompt(`Reason for applying version ${detail.versionNumber} to ${workspace?.name || 'this college'} (required):`) || '';
    if (reason.trim().length < 5) { setError('Enter a reason of at least five characters.'); return; }
    if (!window.confirm(`Apply version ${detail.versionNumber} to ${workspace?.name}? College-customized items and student progress are preserved.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await applySharedContent(detail.id, selectedWorkspaceId, reason);
      await refreshOperations();
      setNotice(`Applied v${result.versionNumber} to ${result.workspaceName}: ${result.materialAdded} materials added, ${result.materialUpdated} updated, ${result.materialPreserved} customized materials preserved; ${result.assessmentAdded} assessments added, ${result.assessmentUpdated} updated, ${result.assessmentPreserved} customized assessments preserved.`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not apply this content version.'); }
    finally { setBusy(false); }
  };
  const rollback = async (application: SharedContentApplication) => {
    const reason = window.prompt(`Reason for rolling ${application.workspaceName} back to version ${application.versionNumber} (required):`) || '';
    if (reason.trim().length < 5) { setError('Enter a reason of at least five characters.'); return; }
    if (!window.confirm(`Reapply published version ${application.versionNumber} to ${application.workspaceName}? This is recorded as a new history entry.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await rollbackSharedContent(application.versionId, application.workspaceId, reason);
      await refreshOperations(); await refreshVersions();
      setNotice(`Rolled ${result.workspaceName} back to shared content v${result.versionNumber}.`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not roll back shared content.'); }
    finally { setBusy(false); }
  };

  const startNewMaterial = () => {
    if (!editable) return;
    if (editorDirty && !window.confirm('Discard unsaved material editor changes?')) return;
    setSelectedMaterialId(''); setEditingMaterialId(''); setMaterialForm(newMaterialForm(selectedDay)); setEditorDirty(false); setEditorOpen(true); setPreview(false);
  };
  const closeEditor = () => {
    if (editorDirty && !window.confirm('Discard unsaved material editor changes?')) return;
    setEditorOpen(false);
    setEditorDirty(false);
  };
  useEffect(() => {
    if (!editorOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') closeEditor(); };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); document.body.style.overflow = previousOverflow; };
  }, [editorOpen, editorDirty]);
  const editMaterial = (material: SharedMaterialDraft) => {
    if (editorDirty && selectedMaterialId !== material.id && !window.confirm('Discard unsaved material editor changes?')) return;
    setSelectedMaterialId(material.id); setEditingMaterialId(editable ? material.id : '');
    setMaterialForm({ dayNumber: material.dayNumber, title: material.title, materialType: material.materialType, contentUrl: material.contentUrl || '', contentText: material.contentText || '', contentFormat: material.contentFormat || 'markdown', isRequired: material.isRequired });
    setEditorDirty(false); setEditorOpen(true); setPreview(!editable);
  };
  const saveMaterialToDraft = (event: FormEvent) => {
    event.preventDefault();
    if (!detail || !editable) return;
    const current = detail.materials;
    const previousMaterial = current.find((item) => item.id === editingMaterialId);
    const position = previousMaterial?.dayNumber === materialForm.dayNumber
      ? previousMaterial.position
      : current.filter((item) => item.dayNumber === materialForm.dayNumber).length;
    const material: SharedMaterialDraft = {
      id: editingMaterialId || crypto.randomUUID(), ...materialForm,
      contentUrl: materialForm.materialType === 'text' ? null : materialForm.contentUrl,
      contentText: materialForm.materialType === 'text' ? materialForm.contentText : null,
      position,
    };
    setDetail({ ...detail, materials: editingMaterialId ? current.map((item) => item.id === editingMaterialId ? material : item) : [...current, material] });
    setSelectedDay(material.dayNumber); setSelectedMaterialId(material.id); setEditingMaterialId(material.id); setMaterialForm({ ...materialForm });
    setEditorDirty(false); setDirty(true); setEditorOpen(false); setNotice('Material updated in this draft. Save the draft to keep the change.');
  };
  const removeMaterial = (id: string) => {
    if (!detail || !editable || !window.confirm('Remove this material from the draft? Already applied college copies are not deleted.')) return;
    setDetail({ ...detail, materials: detail.materials.filter((item) => item.id !== id) });
    setDirty(true);
    if (selectedMaterialId === id) { setEditorOpen(false); setSelectedMaterialId(''); setEditingMaterialId(''); }
    setNotice('Material removed from this draft. Save the draft to keep the change.');
  };
  const moveMaterial = (material: SharedMaterialDraft, offset: -1 | 1) => {
    if (!detail || !editable) return;
    const ordered = [...dayMaterials];
    const index = ordered.findIndex((item) => item.id === material.id);
    const nextIndex = index + offset;
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;
    [ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]];
    const positions = new Map(ordered.map((item, position) => [item.id, position]));
    setDetail({ ...detail, materials: detail.materials.map((item) => item.dayNumber === selectedDay ? { ...item, position: positions.get(item.id) ?? item.position } : item) });
    setDirty(true);
  };
  const selectDay = (dayNumber: number) => {
    if (editorDirty && !window.confirm('Discard unsaved material editor changes?')) return;
    setSelectedDay(dayNumber); setQuery(''); setSelectedMaterialId(''); setEditorOpen(false); setEditorDirty(false);
  };
  const toggleAssessment = (id: string, included: boolean) => {
    if (!detail || !editable) return;
    const selected = new Set(detail.enabledAssessmentIds);
    included ? selected.add(id) : selected.delete(id);
    setDetail({ ...detail, enabledAssessmentIds: Array.from(selected) }); setDirty(true);
  };

  const renderMaterialPreview = () => viewingPdf ? <>
    <div className="relative h-[72vh] min-h-[50vh] w-full flex-1 bg-slate-950">
      <iframe title={materialForm.title || 'PDF document'} src={embeddedPdfUrl(materialForm.contentUrl)} referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full border-0" />
      {isGoogleHostedPdf(materialForm.contentUrl) && <div aria-hidden="true" onClick={(event) => { event.preventDefault(); event.stopPropagation(); }} className="absolute right-0 top-0 z-10 h-14 w-14 cursor-default rounded-bl-md bg-[#1f1f1f]" />}
    </div>
    <p className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2 text-[11px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 sm:px-6"><span>This preview keeps you in the content editor. A browser preview cannot fully prevent copying, screen capture, or access to an externally hosted source.</span><a href={materialForm.contentUrl || '#'} target="_blank" rel="noreferrer" className="shrink-0 font-semibold text-indigo-600 hover:underline dark:text-indigo-300">Open original PDF</a></p>
  </> : <div className="min-h-64 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><p className="text-[10px] font-bold uppercase text-slate-400">Day {materialForm.dayNumber} · {materialForm.isRequired ? 'Required' : 'Optional'} · {materialForm.materialType}</p><h3 className="mt-2 text-xl font-bold">{materialForm.title || 'Material title'}</h3>{materialForm.materialType === 'text' ? <article className="lesson-rich-content mx-auto mt-5 max-w-3xl text-sm leading-7 text-slate-700" dangerouslySetInnerHTML={{ __html: renderPreviewHtml(materialForm.contentText || '<p>Lesson content preview will appear here.</p>', materialForm.contentFormat) }} /> : materialForm.materialType === 'video' && isDirectVideo(materialForm.contentUrl) ? <video src={materialForm.contentUrl} controls preload="metadata" className="mt-5 aspect-video w-full rounded-xl bg-slate-950" /> : materialForm.materialType === 'video' && embeddedVideoUrl(materialForm.contentUrl) ? <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-950"><div className="aspect-video"><iframe title={`${materialForm.title || 'Lesson'} video preview`} src={embeddedVideoUrl(materialForm.contentUrl) || undefined} allow="accelerometer; autoplay; encrypted-media; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="h-full w-full border-0" /></div><a href={materialForm.contentUrl || '#'} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-2 break-all px-4 py-3 text-xs font-semibold text-indigo-700"><Link2 size={14}/>{materialForm.contentUrl}</a></div> : <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-sm text-slate-600">A preview is not available for this link. Open it in a new tab to verify the resource.</p><a href={materialForm.contentUrl || '#'} target="_blank" rel="noreferrer" className="mt-3 inline-flex max-w-full items-center gap-2 break-all text-sm font-semibold text-indigo-700"><Link2 size={16}/>{materialForm.contentUrl || 'Resource URL'}</a></div>}</div>;

  if (loading && !versions.length) return <div className="flex min-h-64 items-center justify-center text-sm text-slate-500">Loading shared content library…</div>;
  const selectedVersion = versions.find((item) => item.id === selectedVersionId);
  const applicableWorkspaces = workspaces.filter((item) => ['onboarding', 'active'].includes(item.lifecycleStatus));
  const totalMaterials = detail?.materials.length || 0;
  const includedAssessments = detail?.enabledAssessmentIds.length || 0;
  const dayCount = (dayNumber: number) => detail?.materials.filter((material) => material.dayNumber === dayNumber).length || 0;
  const emptyDays = CURRICULUM_40_DAYS.filter((item) => dayCount(item.dayNumber) === 0).length;
  const authoringTab = (key: 'materials' | 'assessments', label: string) => <button onClick={() => setAuthorTab(key)} className={`rounded-lg px-3 py-2 text-xs font-bold ${authorTab === key ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>{label}</button>;

  return <section className="space-y-5 rounded-2xl bg-white p-5 shadow-sm">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">TalentEdge content studio</p><h1 className="mt-1 text-2xl font-extrabold">Shared content</h1><p className="mt-1 text-sm text-slate-500">Build the curriculum once, then review and release it to colleges.</p></div><button disabled={busy || loading} onClick={() => void newDraft()} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"><Plus size={16}/>Create draft</button></header>
    <nav aria-label="Shared content sections" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"><button onClick={() => setView('author')} className={`rounded-lg px-4 py-2 text-sm font-bold ${view === 'author' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}>Author Content</button><button onClick={() => setView('releases')} className={`rounded-lg px-4 py-2 text-sm font-bold ${view === 'releases' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}>Releases &amp; Rollout</button></nav>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{notice && <p role="status" className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {!versions.length && !loading ? <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">The shared content library is not initialized. Run `npm run db:migrate-auth` and reload this page.</p> : view === 'author' ? <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"><div className="flex flex-wrap items-center gap-3"><label className="min-w-56 flex-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">Release<select value={selectedVersionId} onChange={(event) => chooseVersion(event.target.value)} className={`${inputClass} mt-1 text-sm font-semibold normal-case tracking-normal`}><option value="">Choose a release</option>{versions.map((item) => <option key={item.id} value={item.id}>v{item.versionNumber} · {item.title} · {item.status}</option>)}</select></label><span className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase ${editable ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{detail?.status || 'Loading'}</span>{editable && <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${dirty || editorDirty ? 'text-amber-700' : 'text-emerald-700'}`}>{dirty || editorDirty ? <><span className="h-2 w-2 rounded-full bg-amber-500"/>Unsaved changes</> : <><Check size={14}/>Draft saved</>}</span>}{editable && <div className="flex gap-2"><button disabled={busy || !dirty} onClick={() => void saveDraft()} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40">Save draft</button><button disabled={busy} onClick={() => void publish()} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50">Review &amp; publish</button></div>}</div>{detail && <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">{editable ? <label className="min-w-56 flex-1 text-[11px] font-semibold text-slate-500">Release name<input disabled={!editable} value={detail.title} onChange={(event) => { setDetail({ ...detail, title: event.target.value }); setDirty(true); }} className={`${inputClass} mt-1 disabled:bg-slate-100`}/></label> : <div className="min-w-56 flex-1"><span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Release name</span><p className="mt-1 truncate text-sm font-bold text-slate-800">{detail.title}</p></div>}<span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800">40 days · {phases.length} phases</span><span className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">{totalMaterials} materials</span><span className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">{includedAssessments} assessments</span></div>}</div>
      {detail && <>
        <div className="flex gap-2">{authoringTab('materials', 'Learning materials')}{authoringTab('assessments', 'Assessment templates')}</div>
        {authorTab === 'materials' ? <div className="grid min-h-[620px] gap-4 lg:grid-cols-[minmax(220px,0.72fr)_minmax(0,1.28fr)] 2xl:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3"><div className="flex items-center justify-between"><div><h2 className="text-sm font-extrabold">Curriculum</h2><p className="text-[11px] text-slate-500">Navigate by phase and day</p></div><span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-slate-600">40 days</span></div><label className="relative block"><Search size={14} className="absolute left-3 top-3 text-slate-400"/><input value={curriculumQuery} onChange={(event) => setCurriculumQuery(event.target.value)} placeholder="Find a day…" className={`${inputClass} pl-9 text-xs`} aria-label="Search curriculum days"/></label><div className="max-h-[560px] space-y-4 overflow-y-auto pr-1">{phases.map((phase) => { const days = CURRICULUM_40_DAYS.filter((item) => item.phaseId === phase.id && (!curriculumQuery || `day ${item.dayNumber} ${item.topic}`.toLowerCase().includes(curriculumQuery.toLowerCase()))); return days.length ? <div key={phase.id}><p className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{phase.name}</p><div className="mt-1 space-y-1">{days.map((item) => { const count = dayCount(item.dayNumber); return <button key={item.dayNumber} onClick={() => selectDay(item.dayNumber)} aria-current={selectedDay === item.dayNumber ? 'page' : undefined} className={`group flex w-full items-center gap-2 rounded-xl px-2.5 py-2.5 text-left transition ${selectedDay === item.dayNumber ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold ${selectedDay === item.dayNumber ? 'bg-white/15 text-white' : 'bg-white text-slate-500'}`}>{item.dayNumber}</span><span className="min-w-0 flex-1"><strong className="block text-xs">Day {item.dayNumber}</strong><span className={`block truncate text-[10px] ${selectedDay === item.dayNumber ? 'text-indigo-100' : 'text-slate-500'}`}>{item.topic}</span></span><span className={`shrink-0 rounded-md px-1.5 py-1 text-[9px] font-bold ${selectedDay === item.dayNumber ? 'bg-white/15 text-white' : count ? 'bg-white text-slate-500' : 'bg-amber-100 text-amber-800'}`}>{count || '—'}</span></button>; })}</div></div> : null; })}{!CURRICULUM_40_DAYS.some((item) => `day ${item.dayNumber} ${item.topic}`.toLowerCase().includes(curriculumQuery.toLowerCase())) && <p className="px-2 py-5 text-center text-xs text-slate-500">No matching days</p>}</div>{emptyDays > 0 && <p className="rounded-xl border border-amber-100 bg-amber-50 p-2.5 text-[10px] font-medium text-amber-900">{emptyDays} {emptyDays === 1 ? 'day needs' : 'days need'} content</p>}</aside>
          <section className="min-w-0 space-y-3 rounded-2xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">Curriculum day {selectedDay}</p><h2 className="mt-1 text-base font-extrabold">{day?.topic}</h2><p className="mt-1 text-xs text-slate-500">{dayMaterials.length} {dayMaterials.length === 1 ? 'item' : 'items'} · in learning order</p></div><button disabled={!editable} onClick={startNewMaterial} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-40"><Plus size={15}/>Add material</button></div>
            <label className="relative block"><Search size={14} className="absolute left-3 top-3 text-slate-400"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search materials in this day" className={`${inputClass} pl-9 text-xs`} aria-label="Search materials in the selected day"/></label><div className="flex flex-wrap gap-2"><select aria-label="Filter by material type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className={`${inputClass} min-w-0 flex-1 text-xs`}><option value="all">All types</option><option value="text">Text</option><option value="video">Video</option><option value="pdf">PDF</option></select><select aria-label="Filter required status" value={requiredFilter} onChange={(event) => setRequiredFilter(event.target.value)} className={`${inputClass} min-w-0 flex-1 text-xs`}><option value="all">Required + optional</option><option value="required">Required</option><option value="optional">Optional</option></select></div>
            <div className="space-y-2">{visibleMaterials.map((material, index) => <article key={material.id} className={`group rounded-xl border p-3 transition ${selectedMaterialId === material.id ? 'border-indigo-300 bg-indigo-50/70 shadow-sm' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'}`}><button onClick={() => editMaterial(material)} className="flex w-full items-start gap-3 text-left"><span className={`mt-0.5 rounded-lg p-2 ${material.materialType === 'video' ? 'bg-rose-50 text-rose-600' : material.materialType === 'pdf' ? 'bg-amber-50 text-amber-700' : 'bg-indigo-50 text-indigo-600'}`}><FileText size={15}/></span><span className="min-w-0 flex-1"><strong className="block truncate text-sm text-slate-800">{material.title}</strong><span className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] capitalize text-slate-500"><span>{material.materialType}</span><span>·</span><span>{material.isRequired ? 'Required' : 'Optional'}</span></span></span></button>{editable && <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 opacity-100 2xl:opacity-70 2xl:group-hover:opacity-100"><div className="flex gap-1"><button aria-label={`Move ${material.title} up`} title={canReorder ? 'Move up' : 'Clear filters to reorder'} disabled={!canReorder || index === 0} onClick={() => moveMaterial(material, -1)} className="rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-30"><ArrowUp size={13}/></button><button aria-label={`Move ${material.title} down`} title={canReorder ? 'Move down' : 'Clear filters to reorder'} disabled={!canReorder || index === visibleMaterials.length - 1} onClick={() => moveMaterial(material, 1)} className="rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-30"><ArrowDown size={13}/></button></div><div className="flex gap-3"><button onClick={() => editMaterial(material)} className="text-xs font-bold text-indigo-700">Edit</button><button onClick={() => removeMaterial(material.id)} className="text-xs font-bold text-rose-700">Remove</button></div></div>}</article>)}{visibleMaterials.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-7 text-center"><BookOpen size={24} className="mx-auto text-indigo-300"/><p className="mt-2 text-sm font-bold text-slate-700">{dayMaterials.length ? 'No matches for these filters' : 'Start building this day'}</p><p className="mt-1 text-xs text-slate-500">{dayMaterials.length ? 'Adjust your search or filters to see the materials.' : 'Add a lesson, video, or PDF for students.'}</p>{!dayMaterials.length && <button disabled={!editable} onClick={startNewMaterial} className="mt-3 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">Add the first material</button>}</div>}</div>
          </section>
          {editorOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor(); }}><section role="dialog" aria-modal="true" aria-labelledby="shared-content-editor-title" className={`flex h-full w-full ${viewingPdf ? 'max-w-6xl' : 'max-w-5xl'} max-h-[94vh] flex-col overflow-hidden bg-white shadow-2xl sm:h-[92vh] sm:max-h-[900px] sm:rounded-2xl`}><header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4"><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">{viewingPdf ? `Day ${materialForm.dayNumber} learning material` : editable ? 'Content editor' : 'Published content'}</p><h2 id="shared-content-editor-title" className="mt-1 truncate text-lg font-extrabold">{viewingPdf ? materialForm.title || 'PDF preview' : editable ? editingMaterialId ? 'Edit material' : 'New material' : 'Material preview'}</h2>{!viewingPdf && <p className="mt-1 text-xs text-slate-500">{editable ? `Day ${materialForm.dayNumber} · ${materialForm.materialType}` : 'Published content is read-only.'}</p>}</div><div className="flex items-center gap-2">{editable && <div className="flex rounded-xl bg-slate-100 p-1"><button onClick={() => setPreview(false)} className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${!preview ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`}>Edit</button><button onClick={() => setPreview(true)} className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${preview ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`}>Preview</button></div>}<button aria-label="Close editor" onClick={closeEditor} className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"><X size={18}/></button></div></header><div className={viewingPdf ? 'flex min-h-0 flex-1 flex-col bg-slate-100 dark:bg-slate-950' : 'min-h-0 flex-1 overflow-y-auto p-5'}>{(preview || !editable) ? renderMaterialPreview() : <form onSubmit={saveMaterialToDraft} className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold sm:col-span-2">Title<input required minLength={2} maxLength={191} value={materialForm.title} onChange={(event) => { setMaterialForm({ ...materialForm, title: event.target.value }); setEditorDirty(true); }} className={`${inputClass} mt-1.5`}/></label><label className="text-sm font-semibold">Curriculum day<select value={materialForm.dayNumber} onChange={(event) => { setMaterialForm({ ...materialForm, dayNumber: Number(event.target.value) }); setEditorDirty(true); }} className={`${inputClass} mt-1.5`}>{CURRICULUM_40_DAYS.map((item) => <option key={item.dayNumber} value={item.dayNumber}>Day {item.dayNumber} · {item.topic}</option>)}</select></label><label className="text-sm font-semibold">Material type<select value={materialForm.materialType} onChange={(event) => { setMaterialForm({ ...materialForm, materialType: event.target.value as MaterialForm['materialType'] }); setEditorDirty(true); }} className={`${inputClass} mt-1.5`}><option value="text">Text lesson</option><option value="video">Video</option><option value="pdf">PDF</option></select></label><label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" checked={materialForm.isRequired} onChange={(event) => { setMaterialForm({ ...materialForm, isRequired: event.target.checked }); setEditorDirty(true); }}/>Required for day completion</label>{materialForm.materialType === 'text' ? <><label className="text-sm font-semibold">Format<select value={materialForm.contentFormat} onChange={(event) => { setMaterialForm({ ...materialForm, contentFormat: event.target.value as MaterialForm['contentFormat'] }); setEditorDirty(true); }} className={`${inputClass} mt-1.5`}><option value="markdown">Markdown</option><option value="html">HTML</option></select></label><div className="hidden sm:block"/><label className="text-sm font-semibold sm:col-span-2">Lesson content<textarea required rows={18} maxLength={50000} value={materialForm.contentText} onChange={(event) => { setMaterialForm({ ...materialForm, contentText: event.target.value }); setEditorDirty(true); }} className={`${inputClass} mt-1.5 min-h-[320px] font-mono`} placeholder="# Lesson title\n\nWrite the shared lesson…"/></label></> : <label className="text-sm font-semibold sm:col-span-2">Resource URL<input required type="url" value={materialForm.contentUrl} onChange={(event) => { setMaterialForm({ ...materialForm, contentUrl: event.target.value }); setEditorDirty(true); }} className={`${inputClass} mt-1.5`} placeholder="https://…"/></label>}<div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:col-span-2"><span className="text-xs text-slate-500">{editorDirty ? 'Unsaved editor changes' : 'Changes apply to this draft'}</span><div className="flex gap-2"><button type="button" onClick={closeEditor} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white">{editingMaterialId ? 'Save changes' : 'Add to draft'}</button></div></div></form>}</div></section></div>}
        </div> : <section className="rounded-xl border border-slate-200 p-4"><div><h2 className="font-bold">Assessment templates</h2><p className="mt-1 text-xs text-slate-500">Choose which built-in assessments this release includes. Question authoring is not available in this version of the library.</p></div><div className="mt-3 divide-y divide-slate-100">{detail.assessmentTemplates.map((assessment) => { const included = detail.enabledAssessmentIds.includes(assessment.id); return <label key={assessment.id} className="flex items-center gap-3 py-3"><input disabled={!editable} type="checkbox" checked={included} onChange={(event) => toggleAssessment(assessment.id, event.target.checked)}/><span className="min-w-0 flex-1"><strong className="block text-sm">Day {assessment.dayNumber} · {assessment.title}</strong><span className="text-[10px] capitalize text-slate-500">{assessment.type.replaceAll('_', ' ')} · {assessment.questionCount} questions · {assessment.totalMarks} marks</span></span><span className="text-[10px] text-slate-500">{assessment.durationMinutes} min</span></label>; })}{detail.assessmentTemplates.length === 0 && <p className="py-4 text-xs text-slate-500">No assessment templates in this release.</p>}</div></section>}
      </>}
    </div> : <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">Release history</h2><p className="mt-1 text-xs text-slate-500">Drafts are editable. Published versions are immutable and must be applied to colleges separately.</p></div><button disabled={busy} onClick={() => void newDraft()} className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Create draft version</button></div><div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{versions.map((item) => <button key={item.id} onClick={() => { chooseVersion(item.id); setView('author'); }} className={`rounded-xl border p-4 text-left ${selectedVersionId === item.id ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 hover:bg-slate-50'}`}><div className="flex items-center justify-between"><strong className="text-sm">v{item.versionNumber}</strong><span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${item.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{item.status}</span></div><span className="mt-2 block truncate text-sm text-slate-700">{item.title}</span><span className="mt-2 block text-[10px] text-slate-500">{item.materialCount} materials · {item.assessmentCount} tests · applied to {item.appliedWorkspaceCount} colleges</span><span className="mt-2 block text-[10px] text-slate-400">{item.publishedAt ? `Published ${item.publishedAt} UTC` : `Created ${item.createdAt} UTC`}</span></button>)}</div></section>
      {selectedVersion?.status === 'published' && <section className="grid gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 md:grid-cols-[1fr_auto]"><div><h2 className="text-sm font-bold">Apply a published release</h2><p className="mt-1 text-xs text-emerald-900/70">Selected: v{selectedVersion.versionNumber} · {selectedVersion.title}. College-customized items and student progress are preserved.</p><select value={selectedWorkspaceId} onChange={(event) => setSelectedWorkspaceId(event.target.value)} className={`${inputClass} mt-3`}><option value="">Select an onboarding or active college</option>{applicableWorkspaces.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.name} · {workspace.lifecycleStatus}</option>)}</select></div><button disabled={busy || !selectedWorkspaceId} onClick={() => void apply()} className="self-end rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">Apply selected release</button></section>}
      <section className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">Rollout status by college</h2><p className="mt-1 text-xs text-slate-500">Coverage against the latest published release.</p></div><button disabled={busy} onClick={() => void refreshOperations().catch((err) => setError(err.message))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold disabled:opacity-50">Refresh</button></div>{rollout ? <><div className="mt-4 grid gap-3 sm:grid-cols-4"><div className="rounded-lg bg-slate-50 p-3"><span className="text-[10px] font-semibold uppercase text-slate-500">Eligible</span><strong className="mt-1 block text-xl">{rollout.totalEligible}</strong></div><div className="rounded-lg bg-emerald-50 p-3"><span className="text-[10px] font-semibold uppercase text-emerald-700">Current</span><strong className="mt-1 block text-xl text-emerald-800">{rollout.current}</strong></div><div className="rounded-lg bg-amber-50 p-3"><span className="text-[10px] font-semibold uppercase text-amber-700">Behind latest</span><strong className="mt-1 block text-xl text-amber-900">{rollout.behind}</strong></div><div className="rounded-lg bg-rose-50 p-3"><span className="text-[10px] font-semibold uppercase text-rose-700">Not applied</span><strong className="mt-1 block text-xl text-rose-800">{rollout.notApplied}</strong></div></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="text-[10px] uppercase text-slate-500"><tr><th className="py-2 pr-3">College</th><th className="py-2 pr-3">Lifecycle</th><th className="py-2 pr-3">Current version</th><th className="py-2 pr-3">Latest published</th><th className="py-2 pr-3">Applied at</th><th className="py-2">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{rollout.colleges.map((college) => { const [label, style] = releaseStatus(college.status); return <tr key={college.workspaceId}><td className="py-3 pr-3 font-semibold">{college.workspaceName}</td><td className="py-3 pr-3 capitalize text-slate-500">{college.lifecycleStatus}</td><td className="py-3 pr-3">{college.appliedVersionNumber ? `v${college.appliedVersionNumber} · ${college.appliedVersionTitle}` : '—'}</td><td className="py-3 pr-3">{college.latestPublishedVersionNumber ? `v${college.latestPublishedVersionNumber} · ${college.latestPublishedTitle}` : 'No published release'}</td><td className="py-3 pr-3 text-slate-500">{college.appliedAt ? `${college.appliedAt} UTC` : '—'}</td><td className="py-3"><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${style}`}>{label}</span></td></tr>; })}{rollout.colleges.length === 0 && <tr><td colSpan={6} className="py-4 text-center text-slate-500">No colleges found.</td></tr>}</tbody></table></div></> : <p className="mt-4 text-xs text-slate-500">Loading rollout status…</p>}</section>
      <section className="rounded-xl border border-slate-200 p-4"><h2 className="font-bold">College application history</h2><p className="mt-1 text-xs text-slate-500">Each publish application and rollback is recorded with its actor, reason, and change summary.</p><div className="mt-3 space-y-3">{applications.map((application) => { const latest = applications.find((item) => item.workspaceId === application.workspaceId); const canRollback = versions.some((item) => item.id === application.versionId && item.status === 'published') && latest?.id !== application.id && application.versionNumber < (latest?.versionNumber || 0); return <article key={application.id} className="rounded-lg border border-slate-100 p-3"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-bold">{application.workspaceName} · v{application.versionNumber}: {application.versionTitle}</p><p className="mt-1 text-[11px] text-slate-500">Applied by {application.appliedBy} · {application.appliedAt} UTC</p><p className="mt-2 text-xs"><strong>Reason:</strong> {application.reason}</p><p className="mt-1 text-[10px] text-slate-500">Materials: {application.result.materialAdded || 0} added, {application.result.materialUpdated || 0} updated, {application.result.materialPreserved || 0} preserved, {application.result.materialArchived || 0} archived · Assessments: {application.result.assessmentAdded || 0} added, {application.result.assessmentUpdated || 0} updated, {application.result.assessmentPreserved || 0} preserved, {application.result.assessmentArchived || 0} archived</p></div>{canRollback && <button disabled={busy} onClick={() => void rollback(application)} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 disabled:opacity-50">Roll back to v{application.versionNumber}</button>}</div></article>; })}{!applications.length && <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">No shared content has been applied yet.</p>}</div></section>
    </div>}
  </section>;
};


