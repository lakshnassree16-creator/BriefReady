import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Eraser,
  FileText,
  FolderKanban,
  GitCompare,
  HelpCircle,
  Layers,
  Loader2,
  MessageSquarePlus,
  Plus,
  Quote,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import BriefSectionNav from '../components/BriefSectionNav';
import SaveProjectModal from '../components/SaveProjectModal';
import {
  createProject,
  exportBriefAsDocx,
  exportBriefAsPdf,
  formatCompleteBriefAsText,
  formatSectionAsText,
  updateProject,
} from '../services/api';
import { useAuth } from '../context/AuthContext';

const LOADING_STEPS = [
  'Validating & isolating client request',
  'Extracting structured requirements & gaps',
  'Verifying verbatim source quotations',
  'Building editable deliverables & questions',
];

const PRIORITY_STYLES = {
  critical: 'bg-[#D65C55]/15 text-[#B83B35] border-[#D65C55]/40',
  important: 'bg-[#E5A13D]/15 text-[#9C650D] border-[#E5A13D]/45',
  optional: 'bg-[#4D9B75]/15 text-[#2E7D5B] border-[#4D9B75]/40',
};

function SectionHeader({ number, title, subtitle, badge, onCopy }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#101014]/10 pb-4 mb-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#101014] px-2 font-mono text-xs font-bold text-[#FF7900]">
            {number}
          </span>
          <h2 className="font-display text-xl font-extrabold text-[#101014]">{title}</h2>
          {badge}
        </div>
        {subtitle && <p className="mt-1 text-xs sm:text-sm text-[#5C5652]">{subtitle}</p>}
      </div>
      <button
        type="button"
        onClick={onCopy}
        className="inline-flex shrink-0 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-[#101014]/15 bg-[#F5EDE5] px-3 py-1.5 text-xs font-semibold text-[#101014] transition-colors hover:border-[#FF6500] hover:text-[#E94B00] cursor-pointer"
      >
        <ClipboardCopy className="h-3.5 w-3.5" />
        <span>Copy Section</span>
      </button>
    </div>
  );
}

function HighlightedOriginalText({ text, requirements }) {
  const ranges = useMemo(() => {
    if (!text || !requirements?.length) return [];
    const found = [];
    const lowerText = text.toLowerCase();
    for (const req of requirements) {
      const q = (req.source_quote || '').trim();
      if (q.length < 3) continue;
      const idx = lowerText.indexOf(q.toLowerCase());
      if (idx !== -1) {
        found.push({ start: idx, end: idx + q.length });
      }
    }
    found.sort((a, b) => a.start - b.start);
    const merged = [];
    for (const r of found) {
      if (!merged.length || r.start >= merged[merged.length - 1].end) {
        merged.push({ ...r });
      } else if (r.end > merged[merged.length - 1].end) {
        merged[merged.length - 1].end = r.end;
      }
    }
    return merged;
  }, [text, requirements]);

  if (!ranges.length) {
    return <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#101014]">{text}</p>;
  }

  const nodes = [];
  let cursor = 0;
  ranges.forEach((r, idx) => {
    if (r.start > cursor) {
      nodes.push(<span key={`t-${idx}`}>{text.slice(cursor, r.start)}</span>);
    }
    nodes.push(
      <mark
        key={`m-${idx}`}
        className="rounded bg-[#4D9B75]/20 px-1 py-0.5 text-[#101014] ring-1 ring-[#4D9B75]/35"
      >
        {text.slice(r.start, r.end)}
      </mark>
    );
    cursor = r.end;
  });
  if (cursor < text.length) {
    nodes.push(<span key="tail">{text.slice(cursor)}</span>);
  }

  return <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#101014]">{nodes}</p>;
}

export default function GeneratorPage({
  workspace,
  onNavigateLanding,
  onNavigateProjects,
  onRequireAuthForSave,
  onProjectSaved,
  showToast,
  loadingProject = false,
}) {
  const { isAuthenticated } = useAuth();
  const {
    rawRequest,
    setRawRequest,
    brief,
    updateBrief,
    activeProject,
    isDirty,
    markProjectSaved,
    isAnalyzing,
    analysisStep,
    errorState,
    backendStatus,
    runAnalysis,
    loadDemoRequest,
    clearAll,
    clearInputOnly,
  } = workspace;

  const [newObjective, setNewObjective] = useState('');
  const [newUser, setNewUser] = useState('');
  const [newDeliverableTitle, setNewDeliverableTitle] = useState('');
  const [newDeliverableCat, setNewDeliverableCat] = useState('Deliverable');
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionPriority, setNewQuestionPriority] = useState('important');
  const [newQuestionFocus, setNewQuestionFocus] = useState('Scope');
  const [exportingType, setExportingType] = useState(null);
  const [highlightMatches, setHighlightMatches] = useState(true);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveSuccessBanner, setSaveSuccessBanner] = useState(null);

  const handleSaveProjectClick = async () => {
    if (!brief) return;
    if (!isAuthenticated) {
      onRequireAuthForSave?.();
      return;
    }

    if (activeProject?.id) {
      // Directly persist edits to the existing cloud project
      setIsSavingProject(true);
      try {
        const updated = await updateProject(activeProject.id, {
          title: brief.project_title?.trim() || activeProject.title || 'Untitled Project',
          originalRequest: brief.original_request || rawRequest,
          briefData: brief,
          status: activeProject.status || 'draft',
        });
        markProjectSaved(updated);
        setSaveSuccessBanner({
          title: updated.title,
          updatedAt: updated.updated_at,
          isUpdate: true,
        });
        onProjectSaved?.(updated);
        showToast('Project changes saved to cloud.');
      } catch (err) {
        showToast(err.message || 'Failed to save project changes.', 'error');
      } finally {
        setIsSavingProject(false);
      }
    } else {
      setShowSaveModal(true);
    }
  };

  const handleCreateProjectConfirm = async ({ title, status }) => {
    if (!brief) return;
    setIsSavingProject(true);
    try {
      const created = await createProject({
        title,
        originalRequest: brief.original_request || rawRequest,
        briefData: { ...brief, project_title: title },
        status,
      });
      markProjectSaved(created);
      setShowSaveModal(false);
      setSaveSuccessBanner({
        title: created.title,
        updatedAt: created.updated_at,
        isUpdate: false,
      });
      onProjectSaved?.(created);
      showToast(`Saved “${created.title}” to My Projects.`);
    } catch (err) {
      showToast(err.message || 'Failed to save project.', 'error');
    } finally {
      setIsSavingProject(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    if (!activeProject?.id || !isAuthenticated) return;
    setIsSavingProject(true);
    try {
      const updated = await updateProject(activeProject.id, {
        status: nextStatus,
        title: brief?.project_title?.trim() || activeProject.title,
        briefData: brief || undefined,
      });
      markProjectSaved(updated);
      showToast(`Status updated to ${nextStatus.replace('_', ' ')}.`);
    } catch (err) {
      showToast(err.message || 'Could not update project status.', 'error');
    } finally {
      setIsSavingProject(false);
    }
  };

  const handleCopyText = async (text, label) => {
    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard API unavailable in this browser context.');
      }
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard.`);
    } catch {
      showToast('Could not access clipboard. Select text manually to copy.', 'error');
    }
  };

  const handleExport = async (type) => {
    if (!brief) return;
    setExportingType(type);
    try {
      if (type === 'pdf') {
        await exportBriefAsPdf(brief);
        showToast('PDF brief downloaded.');
      } else {
        await exportBriefAsDocx(brief);
        showToast('DOCX brief downloaded.');
      }
    } catch (err) {
      showToast(err.message || 'Export failed.', 'error');
    } finally {
      setExportingType(null);
    }
  };

  const completedDeliverables = brief?.deliverables?.filter((d) => d.completed).length || 0;
  const totalDeliverables = brief?.deliverables?.length || 0;
  const completionPct = totalDeliverables
    ? Math.round((completedDeliverables / totalDeliverables) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#101014]">
      {/* Workspace Input Section */}
      <section className="border-b border-[#353139] bg-[#101014] hero-grid-bg py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Top Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <button
                type="button"
                onClick={() => onNavigateLanding('#home')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A9A3A0] hover:text-[#FFF8F2] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Overview
              </button>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-[#FFF8F2]">
                BriefReady Analysis Workspace
              </h1>
            </div>

            {/* Live Backend & AI Connection Indicator */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  backendStatus.online
                    ? backendStatus.geminiConfigured
                      ? 'border-[#4D9B75]/40 bg-[#4D9B75]/15 text-[#4D9B75]'
                      : 'border-[#E5A13D]/40 bg-[#E5A13D]/15 text-[#E5A13D]'
                    : 'border-[#D65C55]/40 bg-[#D65C55]/15 text-[#D65C55]'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    backendStatus.online
                      ? backendStatus.geminiConfigured
                        ? 'bg-[#4D9B75]'
                        : 'bg-[#E5A13D]'
                      : 'bg-[#D65C55]'
                  }`}
                />
                {!backendStatus.checked
                  ? 'Checking API...'
                  : !backendStatus.online
                  ? 'Backend Unreachable'
                  : backendStatus.geminiConfigured
                  ? `Gemini Ready (${backendStatus.model})`
                  : 'Gemini API Key Missing • Demo Mode Available'}
              </span>
            </div>
          </div>

          {/* Warm-White Input Card */}
          <div className="rounded-2xl bg-[#FFF8F2] p-5 sm:p-7 text-[#101014] shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <label
                htmlFor="client-request-input"
                className="font-display text-sm sm:text-base font-bold text-[#101014]"
              >
                Paste unstructured client request, email, or project notes
              </label>
              <span
                className={`font-mono text-xs ${
                  rawRequest.length > 15000 ? 'text-[#D65C55] font-bold' : 'text-[#5C5652]'
                }`}
              >
                {rawRequest.length.toLocaleString()} / 15,000 characters
              </span>
            </div>

            <textarea
              id="client-request-input"
              rows={6}
              value={rawRequest}
              onChange={(e) => setRawRequest(e.target.value)}
              placeholder="Paste your client's project requirements, email, or notes here — or click Load Demo Request below to try a realistic college management request."
              className="w-full rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/60 p-4 text-sm sm:text-base text-[#101014] placeholder:text-[#7A736E] focus:border-[#FF6500] focus:bg-[#FFF8F2] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/25 transition-all"
            />

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={loadDemoRequest}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#101014]/15 bg-[#F5EDE5] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#101014] hover:border-[#FF6500] hover:text-[#E94B00] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <FileText className="h-4 w-4 text-[#E94B00]" />
                  Load Demo Request
                </button>
                <button
                  type="button"
                  onClick={clearInputOnly}
                  disabled={isAnalyzing || !rawRequest}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#101014]/15 bg-transparent px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#5C5652] hover:text-[#101014] hover:border-[#101014]/30 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <Eraser className="h-4 w-4" />
                  Clear
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => runAnalysis('demo')}
                  disabled={isAnalyzing}
                  title="Deterministic offline fallback without calling Gemini"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#101014]/15 bg-[#F5EDE5] px-4 py-3 text-xs sm:text-sm font-semibold text-[#101014] hover:border-[#E5A13D] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span>Demo Mode (Offline)</span>
                </button>

                <button
                  type="button"
                  onClick={() => runAnalysis('gemini')}
                  disabled={isAnalyzing}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6500] px-6 py-3 text-sm sm:text-base font-bold text-[#FFF8F2] shadow-lg shadow-[#FF6500]/30 transition-all hover:bg-[#FF7900] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:translate-y-0 cursor-pointer"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Analyzing Request...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Generate Brief</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Error Banner (Honest & Actionable) */}
          <AnimatePresence>
            {errorState && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                role="alert"
                className="mt-5 rounded-2xl border border-[#D65C55]/50 bg-[#19191F] p-5 text-[#FFF8F2]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D65C55]" />
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#FFF8F2]">
                        Analysis Error ({errorState.code})
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm text-[#A9A3A0]">
                        {errorState.message}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => runAnalysis('gemini')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#353139] bg-[#101014] px-3.5 py-2 text-xs font-semibold text-[#FFF8F2] hover:border-[#FF6500] cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry Gemini
                    </button>
                    {errorState.canUseDemo && (
                      <button
                        type="button"
                        onClick={() => runAnalysis('demo')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5A13D] px-3.5 py-2 text-xs font-bold text-[#101014] hover:bg-[#f0b153] cursor-pointer"
                      >
                        Run Clearly-Labelled Demo Mode
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Animated Loading Pipeline */}
          <AnimatePresence>
            {isAnalyzing && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="mt-6 rounded-2xl border border-[#FF6500]/40 bg-[#19191F] p-6"
              >
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF6500]/20 text-[#FF7900]">
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#FFF8F2]">
                        Analyzing Requirements & Verifying Source Quotes
                      </h3>
                      <p className="text-xs text-[#A9A3A0]">
                        Enforcing strict Pydantic validation and anti-hallucination checks...
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#FF7900]">
                    Step {Math.min(analysisStep + 1, 4)} / 4
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-[#101014]">
                  <motion.div
                    className="h-full bg-gradient-to-r from-[#FF6500] to-[#FF7900]"
                    initial={{ width: '15%' }}
                    animate={{ width: `${Math.min((analysisStep + 1) * 25, 95)}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {LOADING_STEPS.map((label, idx) => {
                    const done = idx < analysisStep;
                    const active = idx === analysisStep;
                    return (
                      <div
                        key={label}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                          done
                            ? 'border-[#4D9B75]/40 bg-[#4D9B75]/10 text-[#FFF8F2]'
                            : active
                            ? 'border-[#FF6500]/60 bg-[#FF6500]/10 text-[#FFF8F2]'
                            : 'border-[#353139] bg-[#101014] text-[#A9A3A0]'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4D9B75]" />
                        ) : active ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#FF7900]" />
                        ) : (
                          <span className="h-2 w-2 rounded-full bg-[#353139] shrink-0" />
                        )}
                        <span>{label}</span>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Loading Saved Project Indicator */}
      {loadingProject && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
          <div className="flex items-center gap-3 rounded-2xl border border-[#FF6500]/40 bg-[#19191F] p-5 text-sm text-[#FFF8F2]">
            <Loader2 className="h-5 w-5 animate-spin text-[#FF7900]" />
            <span>Loading saved project from cloud database...</span>
          </div>
        </div>
      )}

      {/* Generated Brief Output Workspace */}
      {brief && !isAnalyzing && !loadingProject && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          {/* Output Action Toolbar */}
          <div className="bg-[#19191F] border-b border-[#353139] py-4">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  {brief.analysis_mode === 'gemini' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4D9B75]/50 bg-[#4D9B75]/15 px-3 py-1 text-xs font-bold text-[#4D9B75]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      LIVE GEMINI AI ({brief.model_used})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5A13D]/50 bg-[#E5A13D]/15 px-3 py-1 text-xs font-bold text-[#E5A13D]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      DEMO MODE (Non-AI Deterministic Fallback)
                    </span>
                  )}

                  {activeProject?.id ? (
                    <>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                          isDirty
                            ? 'border-[#E5A13D]/50 bg-[#E5A13D]/15 text-[#E5A13D]'
                            : 'border-[#4D9B75]/50 bg-[#4D9B75]/15 text-[#4D9B75]'
                        }`}
                      >
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        {isDirty ? 'Unsaved changes' : 'Saved to My Projects'}
                      </span>

                      <select
                        value={activeProject.status || 'draft'}
                        aria-label="Saved project status"
                        disabled={isSavingProject}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="rounded-full border border-[#353139] bg-[#101014] px-3 py-1 text-xs font-semibold text-[#FFF8F2] focus:border-[#FF6500] focus:outline-none cursor-pointer"
                      >
                        <option value="draft">Draft</option>
                        <option value="in_review">In Review</option>
                        <option value="approved">Approved</option>
                        <option value="archived">Archived</option>
                      </select>
                    </>
                  ) : (
                    <span className="text-xs text-[#A9A3A0]">
                      All fields below are live-editable and preserved across exports.
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveProjectClick}
                    disabled={isSavingProject}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                      activeProject?.id && !isDirty
                        ? 'border border-[#4D9B75]/50 bg-[#4D9B75]/15 text-[#4D9B75] hover:bg-[#4D9B75]/25'
                        : 'bg-[#FF6500] text-[#FFF8F2] hover:bg-[#FF7900] shadow-lg shadow-[#FF6500]/25'
                    }`}
                  >
                    {isSavingProject ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : activeProject?.id ? (
                      isDirty ? (
                        <>
                          <Save className="h-3.5 w-3.5" />
                          Save Changes
                        </>
                      ) : (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" />
                          Saved
                        </>
                      )
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" />
                        Save Project
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(formatCompleteBriefAsText(brief), 'Complete brief')
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#353139] bg-[#101014] px-3.5 py-2 text-xs font-semibold text-[#FFF8F2] hover:border-[#FF6500] transition-colors cursor-pointer"
                  >
                    <ClipboardCopy className="h-3.5 w-3.5 text-[#FF7900]" />
                    Copy Complete Brief
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExport('pdf')}
                    disabled={exportingType !== null}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#353139] bg-[#101014] px-3.5 py-2 text-xs font-semibold text-[#FFF8F2] hover:border-[#FF6500] disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#FF7900]" />
                    {exportingType === 'pdf' ? 'Exporting...' : 'Download PDF'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExport('docx')}
                    disabled={exportingType !== null}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#353139] bg-[#101014] px-3.5 py-2 text-xs font-semibold text-[#FFF8F2] hover:border-[#FF6500] disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#FF7900]" />
                    {exportingType === 'docx' ? 'Exporting...' : 'Download DOCX'}
                  </button>

                  <button
                    type="button"
                    onClick={() => runAnalysis(brief.analysis_mode || 'gemini')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#353139] bg-[#101014] px-3.5 py-2 text-xs font-semibold text-[#FFF8F2] hover:border-[#FF6500] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regenerate
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSaveSuccessBanner(null);
                      clearAll();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D65C55]/40 bg-[#101014] px-3.5 py-2 text-xs font-semibold text-[#D65C55] hover:bg-[#D65C55]/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear & Start New
                  </button>
                </div>
              </div>

              {/* Confirmation banner after saving */}
              <AnimatePresence>
                {saveSuccessBanner && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#4D9B75]/45 bg-[#4D9B75]/12 px-4 py-2.5 text-xs sm:text-sm text-[#FFF8F2]"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4D9B75]" />
                      <span>
                        <strong className="font-semibold">“{saveSuccessBanner.title}”</strong>{' '}
                        {saveSuccessBanner.isUpdate
                          ? 'updated in Neon PostgreSQL.'
                          : 'saved to your account.'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onNavigateProjects}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#4D9B75] px-3 py-1.5 text-xs font-bold text-[#101014] hover:bg-[#5eb389] transition-colors cursor-pointer"
                      >
                        <FolderKanban className="h-3.5 w-3.5" />
                        Open My Projects
                      </button>
                      <button
                        type="button"
                        onClick={() => setSaveSuccessBanner(null)}
                        className="rounded-md px-2 py-1 text-xs text-[#A9A3A0] hover:text-[#FFF8F2] cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <BriefSectionNav brief={brief} />

          {/* Main Cream/Warm-White Reading & Editing Canvas */}
          <div className="bg-[#F5EDE5] py-10 sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
              {/* 1. PROJECT OVERVIEW */}
              <section
                id="sec-overview"
                className="scroll-mt-36 rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 sm:p-8 shadow-sm"
              >
                <SectionHeader
                  number="01"
                  title="Project Overview"
                  subtitle="Editable summary, purpose, core objectives, and intended user groups."
                  onCopy={() =>
                    handleCopyText(formatSectionAsText('overview', brief), 'Project Overview')
                  }
                />

                <div className="grid gap-5 lg:grid-cols-12">
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#5C5652] mb-1.5">
                        Project Title
                      </label>
                      <input
                        type="text"
                        value={brief.project_title}
                        onChange={(e) => updateBrief({ project_title: e.target.value })}
                        className="w-full rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/50 px-4 py-2.5 font-display text-lg font-bold text-[#101014] focus:border-[#FF6500] focus:bg-[#FFF8F2] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#5C5652] mb-1.5">
                        Project Purpose
                      </label>
                      <textarea
                        rows={2}
                        value={brief.project_purpose}
                        onChange={(e) => updateBrief({ project_purpose: e.target.value })}
                        className="w-full rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/50 px-4 py-2.5 text-sm text-[#101014] focus:border-[#FF6500] focus:bg-[#FFF8F2] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#5C5652] mb-1.5">
                        Short Project Summary
                      </label>
                      <textarea
                        rows={3}
                        value={brief.overview}
                        onChange={(e) => updateBrief({ overview: e.target.value })}
                        className="w-full rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/50 px-4 py-2.5 text-sm text-[#101014] focus:border-[#FF6500] focus:bg-[#FFF8F2] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-5">
                    {/* Objectives */}
                    <div className="rounded-xl bg-[#F5EDE5] border border-[#101014]/10 p-4">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#5C5652] mb-2.5">
                        Main Objectives
                      </label>
                      <div className="space-y-2">
                        {brief.objectives.map((obj, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={obj}
                              onChange={(e) => {
                                const next = [...brief.objectives];
                                next[idx] = e.target.value;
                                updateBrief({ objectives: next });
                              }}
                              className="w-full rounded-lg border border-[#101014]/15 bg-[#FFF8F2] px-3 py-1.5 text-xs sm:text-sm text-[#101014] focus:border-[#FF6500] focus:outline-none"
                            />
                            <button
                              type="button"
                              aria-label="Remove objective"
                              onClick={() =>
                                updateBrief({
                                  objectives: brief.objectives.filter((_, i) => i !== idx),
                                })
                              }
                              className="rounded-lg p-1.5 text-[#5C5652] hover:text-[#D65C55] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2.5 flex gap-2">
                        <input
                          type="text"
                          value={newObjective}
                          onChange={(e) => setNewObjective(e.target.value)}
                          placeholder="Add objective..."
                          className="w-full rounded-lg border border-[#101014]/15 bg-[#FFF8F2] px-3 py-1.5 text-xs text-[#101014] focus:border-[#FF6500] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newObjective.trim()) return;
                            updateBrief({
                              objectives: [...brief.objectives, newObjective.trim()],
                            });
                            setNewObjective('');
                          }}
                          className="rounded-lg bg-[#101014] px-3 py-1.5 text-xs font-semibold text-[#FFF8F2] hover:bg-[#FF6500] transition-colors cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    {/* Intended Users */}
                    <div className="rounded-xl bg-[#F5EDE5] border border-[#101014]/10 p-4">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#5C5652] mb-2.5">
                        Intended Users
                      </label>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {brief.target_users.map((user, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#101014]/15 bg-[#FFF8F2] px-3 py-1 text-xs font-semibold text-[#101014]"
                          >
                            {user}
                            <button
                              type="button"
                              aria-label={`Remove ${user}`}
                              onClick={() =>
                                updateBrief({
                                  target_users: brief.target_users.filter((_, i) => i !== idx),
                                })
                              }
                              className="text-[#5C5652] hover:text-[#D65C55] cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newUser}
                          onChange={(e) => setNewUser(e.target.value)}
                          placeholder="Add user group..."
                          className="w-full rounded-lg border border-[#101014]/15 bg-[#FFF8F2] px-3 py-1.5 text-xs text-[#101014] focus:border-[#FF6500] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newUser.trim()) return;
                            updateBrief({
                              target_users: [...brief.target_users, newUser.trim()],
                            });
                            setNewUser('');
                          }}
                          className="rounded-lg bg-[#101014] px-3 py-1.5 text-xs font-semibold text-[#FFF8F2] hover:bg-[#FF6500] transition-colors cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. CONFIRMED REQUIREMENTS */}
              <section
                id="sec-requirements"
                className="scroll-mt-36 rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 sm:p-8 shadow-sm"
              >
                <SectionHeader
                  number="02"
                  title="Confirmed Requirements"
                  subtitle="Explicit details directly supported by a verbatim quotation from the original request."
                  badge={
                    <span className="rounded-full bg-[#4D9B75]/15 border border-[#4D9B75]/40 px-2.5 py-0.5 text-xs font-bold text-[#2E7D5B]">
                      {brief.confirmed_requirements.length} Evidence-Backed
                    </span>
                  }
                  onCopy={() =>
                    handleCopyText(
                      formatSectionAsText('confirmed_requirements', brief),
                      'Confirmed Requirements'
                    )
                  }
                />

                {brief.confirmed_requirements.length === 0 ? (
                  <p className="rounded-xl bg-[#F5EDE5] p-4 text-sm text-[#5C5652]">
                    No explicitly confirmed requirements could be verified against the supplied request. Review Missing Decisions below.
                  </p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {brief.confirmed_requirements.map((req, idx) => (
                      <div
                        key={req.id || idx}
                        className="rounded-xl border border-[#101014]/10 bg-[#F5EDE5]/60 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={req.category}
                                aria-label="Requirement category"
                                onChange={(e) => {
                                  const next = [...brief.confirmed_requirements];
                                  next[idx] = { ...req, category: e.target.value };
                                  updateBrief({ confirmed_requirements: next });
                                }}
                                className="w-36 rounded-md border border-[#101014]/15 bg-[#FFF8F2] px-2.5 py-1 text-xs font-bold text-[#E94B00] focus:border-[#FF6500] focus:outline-none"
                              />
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#4D9B75]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#2E7D5B]">
                                <CheckCircle2 className="h-3 w-3" />
                                Confirmed
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label="Remove requirement"
                              onClick={() =>
                                updateBrief({
                                  confirmed_requirements: brief.confirmed_requirements.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                              className="rounded-lg p-1.5 text-[#5C5652] hover:text-[#D65C55] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <textarea
                            rows={2}
                            value={req.description}
                            aria-label="Requirement description"
                            onChange={(e) => {
                              const next = [...brief.confirmed_requirements];
                              next[idx] = { ...req, description: e.target.value };
                              updateBrief({ confirmed_requirements: next });
                            }}
                            className="w-full rounded-lg border border-[#101014]/10 bg-[#FFF8F2] px-3 py-2 text-sm font-medium text-[#101014] focus:border-[#FF6500] focus:outline-none"
                          />
                        </div>

                        <div className="rounded-lg border-l-4 border-[#FF6500] bg-[#FFF8F2] p-3">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5C5652] mb-1">
                            <Quote className="h-3 w-3 text-[#FF6500]" />
                            Supporting Source Quote
                          </div>
                          <input
                            type="text"
                            value={req.source_quote}
                            aria-label="Supporting source quote"
                            onChange={(e) => {
                              const next = [...brief.confirmed_requirements];
                              next[idx] = { ...req, source_quote: e.target.value };
                              updateBrief({ confirmed_requirements: next });
                            }}
                            className="w-full bg-transparent text-xs italic text-[#4B4643] focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    updateBrief({
                      confirmed_requirements: [
                        ...brief.confirmed_requirements,
                        {
                          id: `req-custom-${Date.now()}`,
                          description: 'New confirmed requirement (edit description)',
                          source_quote: 'Paste exact supporting quote from original request',
                          category: 'Functional',
                          status: 'confirmed',
                          quote_verified: false,
                        },
                      ],
                    })
                  }
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#101014]/25 px-4 py-2 text-xs font-semibold text-[#101014] hover:border-[#FF6500] hover:text-[#E94B00] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Confirmed Requirement
                </button>
              </section>

              {/* 3. UNCLEAR WORDING & 4. MISSING DECISIONS */}
              <div className="grid gap-8 lg:grid-cols-2">
                {/* 3. UNCLEAR WORDING */}
                <section
                  id="sec-unclear"
                  className="scroll-mt-36 rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 sm:p-8 shadow-sm"
                >
                  <SectionHeader
                    number="03"
                    title="Unclear Wording"
                    subtitle="Ambiguous client phrases that require measurable definition."
                    badge={
                      <span className="rounded-full bg-[#E5A13D]/15 border border-[#E5A13D]/40 px-2.5 py-0.5 text-xs font-bold text-[#9C650D]">
                        {brief.unclear_wording.length} Flagged
                      </span>
                    }
                    onCopy={() =>
                      handleCopyText(
                        formatSectionAsText('unclear_wording', brief),
                        'Unclear Wording'
                      )
                    }
                  />

                  <div className="space-y-4">
                    {brief.unclear_wording.length === 0 ? (
                      <p className="rounded-xl bg-[#F5EDE5] p-4 text-sm text-[#5C5652]">
                        No vague phrases detected.
                      </p>
                    ) : (
                      brief.unclear_wording.map((item, idx) => (
                        <div
                          key={item.id || idx}
                          className="rounded-xl border border-[#E5A13D]/35 bg-[#F5EDE5]/60 p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={item.original_quote}
                              aria-label="Unclear original quote"
                              onChange={(e) => {
                                const next = [...brief.unclear_wording];
                                next[idx] = { ...item, original_quote: e.target.value };
                                updateBrief({ unclear_wording: next });
                              }}
                              className="rounded-lg border border-[#E5A13D]/45 bg-[#E5A13D]/15 px-3 py-1 text-xs font-bold text-[#8A5605] focus:outline-none"
                            />
                            <button
                              type="button"
                              aria-label="Remove unclear wording item"
                              onClick={() =>
                                updateBrief({
                                  unclear_wording: brief.unclear_wording.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                              className="rounded-lg p-1 text-[#5C5652] hover:text-[#D65C55] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C5652]">
                              Why it is unclear
                            </span>
                            <textarea
                              rows={2}
                              value={item.reason}
                              onChange={(e) => {
                                const next = [...brief.unclear_wording];
                                next[idx] = { ...item, reason: e.target.value };
                                updateBrief({ unclear_wording: next });
                              }}
                              className="mt-1 w-full rounded-lg border border-[#101014]/10 bg-[#FFF8F2] px-3 py-1.5 text-xs sm:text-sm text-[#101014] focus:border-[#FF6500] focus:outline-none"
                            />
                          </div>

                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C5652]">
                              Clarification needed
                            </span>
                            <textarea
                              rows={2}
                              value={item.clarification_needed}
                              onChange={(e) => {
                                const next = [...brief.unclear_wording];
                                next[idx] = { ...item, clarification_needed: e.target.value };
                                updateBrief({ unclear_wording: next });
                              }}
                              className="mt-1 w-full rounded-lg border border-[#101014]/10 bg-[#FFF8F2] px-3 py-1.5 text-xs sm:text-sm text-[#101014] focus:border-[#FF6500] focus:outline-none"
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {/* 4. MISSING DECISIONS */}
                <section
                  id="sec-missing"
                  className="scroll-mt-36 rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 sm:p-8 shadow-sm"
                >
                  <SectionHeader
                    number="04"
                    title="Missing Decisions"
                    subtitle="Decisions left unspecified by the client—never guessed by BriefReady."
                    badge={
                      <span className="rounded-full bg-[#FF6500]/15 border border-[#FF6500]/35 px-2.5 py-0.5 text-xs font-bold text-[#E94B00]">
                        {brief.missing_decisions.length} Open
                      </span>
                    }
                    onCopy={() =>
                      handleCopyText(
                        formatSectionAsText('missing_decisions', brief),
                        'Missing Decisions'
                      )
                    }
                  />

                  <div className="space-y-3.5">
                    {brief.missing_decisions.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="rounded-xl border border-[#101014]/10 bg-[#F5EDE5]/60 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <select
                            value={item.priority}
                            aria-label="Missing decision priority"
                            onChange={(e) => {
                              const next = [...brief.missing_decisions];
                              next[idx] = { ...item, priority: e.target.value };
                              updateBrief({ missing_decisions: next });
                            }}
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase focus:outline-none cursor-pointer ${
                              PRIORITY_STYLES[item.priority] || PRIORITY_STYLES.important
                            }`}
                          >
                            <option value="critical">Critical</option>
                            <option value="important">Important</option>
                            <option value="optional">Optional</option>
                          </select>
                          <button
                            type="button"
                            aria-label="Remove missing decision"
                            onClick={() =>
                              updateBrief({
                                missing_decisions: brief.missing_decisions.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="rounded-lg p-1 text-[#5C5652] hover:text-[#D65C55] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <input
                          type="text"
                          value={item.decision}
                          onChange={(e) => {
                            const next = [...brief.missing_decisions];
                            next[idx] = { ...item, decision: e.target.value };
                            updateBrief({ missing_decisions: next });
                          }}
                          className="w-full rounded-lg border border-[#101014]/10 bg-[#FFF8F2] px-3 py-1.5 text-sm font-bold text-[#101014] focus:border-[#FF6500] focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={item.reason}
                          onChange={(e) => {
                            const next = [...brief.missing_decisions];
                            next[idx] = { ...item, reason: e.target.value };
                            updateBrief({ missing_decisions: next });
                          }}
                          className="w-full rounded-lg border border-[#101014]/10 bg-[#FFF8F2] px-3 py-1.5 text-xs sm:text-sm text-[#5C5652] focus:border-[#FF6500] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateBrief({
                        missing_decisions: [
                          ...brief.missing_decisions,
                          {
                            id: `miss-custom-${Date.now()}`,
                            decision: 'New missing decision',
                            reason: 'Explain why client sign-off is required before build.',
                            priority: 'important',
                          },
                        ],
                      })
                    }
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#101014]/25 px-4 py-2 text-xs font-semibold text-[#101014] hover:border-[#FF6500] hover:text-[#E94B00] transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Missing Decision
                  </button>
                </section>
              </div>

              {/* 5. ORIGINAL REQUEST (PRESERVED VERBATIM) */}
              <section
                id="sec-original"
                className="scroll-mt-36 rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 sm:p-8 shadow-sm"
              >
                <SectionHeader
                  number="05"
                  title="Original Request"
                  subtitle="Exact client wording preserved verbatim for side-by-side requirement verification."
                  badge={
                    <button
                      type="button"
                      onClick={() => setHighlightMatches((v) => !v)}
                      className="rounded-full border border-[#4D9B75]/40 bg-[#4D9B75]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2E7D5B] cursor-pointer"
                    >
                      {highlightMatches ? 'Highlighting Verified Quotes' : 'Show Quote Highlights'}
                    </button>
                  }
                  onCopy={() =>
                    handleCopyText(
                      formatSectionAsText('original_request', brief),
                      'Original Request'
                    )
                  }
                />

                <div className="rounded-xl border border-[#101014]/10 bg-[#F5EDE5] p-5">
                  {highlightMatches ? (
                    <HighlightedOriginalText
                      text={brief.original_request}
                      requirements={brief.confirmed_requirements}
                    />
                  ) : (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#101014]">
                      {brief.original_request}
                    </p>
                  )}
                </div>
              </section>

              {/* 6. DELIVERABLES CHECKLIST */}
              <section
                id="sec-deliverables"
                className="scroll-mt-36 rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 sm:p-8 shadow-sm"
              >
                <SectionHeader
                  number="06"
                  title="Deliverables Checklist"
                  subtitle="Interactive execution checklist—separate from unconfirmed assumptions."
                  badge={
                    <span className="rounded-full bg-[#101014] px-3 py-0.5 font-mono text-xs font-bold text-[#FF7900]">
                      {completedDeliverables}/{totalDeliverables} Done ({completionPct}%)
                    </span>
                  }
                  onCopy={() =>
                    handleCopyText(
                      formatSectionAsText('deliverables', brief),
                      'Deliverables Checklist'
                    )
                  }
                />

                {/* Animated Progress Bar */}
                <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-[#F5EDE5]">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF6500] to-[#4D9B75]"
                    animate={{ width: `${completionPct}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>

                <div className="space-y-2.5">
                  <AnimatePresence>
                    {brief.deliverables.map((item, idx) => (
                      <motion.div
                        key={item.id || idx}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border p-3.5 transition-colors ${
                          item.completed
                            ? 'border-[#4D9B75]/40 bg-[#4D9B75]/10'
                            : 'border-[#101014]/10 bg-[#F5EDE5]/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={item.completed}
                            aria-label={`Mark "${item.title}" as ${
                              item.completed ? 'incomplete' : 'complete'
                            }`}
                            onClick={() => {
                              const next = [...brief.deliverables];
                              next[idx] = { ...item, completed: !item.completed };
                              updateBrief({ deliverables: next });
                            }}
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-all cursor-pointer ${
                              item.completed
                                ? 'border-[#4D9B75] bg-[#4D9B75] text-[#FFF8F2] scale-105'
                                : 'border-[#101014]/25 bg-[#FFF8F2] hover:border-[#FF6500]'
                            }`}
                          >
                            {item.completed && <Check className="h-4 w-4 stroke-[3]" />}
                          </button>

                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => {
                              const next = [...brief.deliverables];
                              next[idx] = { ...item, title: e.target.value };
                              updateBrief({ deliverables: next });
                            }}
                            className={`w-full bg-transparent text-sm font-medium focus:outline-none ${
                              item.completed
                                ? 'line-through text-[#5C5652]'
                                : 'text-[#101014]'
                            }`}
                          />
                        </div>

                        <div className="flex items-center justify-end gap-2 shrink-0">
                          <input
                            type="text"
                            value={item.category}
                            aria-label="Deliverable category"
                            onChange={(e) => {
                              const next = [...brief.deliverables];
                              next[idx] = { ...item, category: e.target.value };
                              updateBrief({ deliverables: next });
                            }}
                            className="w-32 rounded-lg border border-[#101014]/15 bg-[#FFF8F2] px-2.5 py-1 text-xs font-semibold text-[#5C5652] focus:border-[#FF6500] focus:outline-none"
                          />
                          <button
                            type="button"
                            aria-label="Delete deliverable"
                            onClick={() =>
                              updateBrief({
                                deliverables: brief.deliverables.filter((_, i) => i !== idx),
                              })
                            }
                            className="rounded-lg p-1.5 text-[#5C5652] hover:text-[#D65C55] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {/* Add Deliverable Form */}
                <div className="mt-4 flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-[#101014]/10">
                  <input
                    type="text"
                    value={newDeliverableTitle}
                    onChange={(e) => setNewDeliverableTitle(e.target.value)}
                    placeholder="Add a custom deliverable..."
                    className="flex-1 rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/60 px-4 py-2 text-sm text-[#101014] focus:border-[#FF6500] focus:bg-[#FFF8F2] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newDeliverableCat}
                    onChange={(e) => setNewDeliverableCat(e.target.value)}
                    placeholder="Category"
                    className="sm:w-36 rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/60 px-3 py-2 text-sm text-[#101014] focus:border-[#FF6500] focus:bg-[#FFF8F2] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newDeliverableTitle.trim()) return;
                      updateBrief({
                        deliverables: [
                          ...brief.deliverables,
                          {
                            id: `deliv-custom-${Date.now()}`,
                            title: newDeliverableTitle.trim(),
                            completed: false,
                            category: newDeliverableCat.trim() || 'Deliverable',
                          },
                        ],
                      });
                      setNewDeliverableTitle('');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#101014] px-4 py-2 text-xs sm:text-sm font-semibold text-[#FFF8F2] hover:bg-[#FF6500] transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add Deliverable
                  </button>
                </div>
              </section>

              {/* 7. CLIENT CLARIFICATION QUESTIONS */}
              <section
                id="sec-questions"
                className="scroll-mt-36 rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 sm:p-8 shadow-sm"
              >
                <SectionHeader
                  number="07"
                  title="Client Clarification Questions"
                  subtitle="Prioritized questions across scope, budget, deadline, technical architecture, and deliverables."
                  badge={
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#101014]/5 px-2.5 py-0.5 text-xs font-bold text-[#101014]">
                      <HelpCircle className="h-3.5 w-3.5 text-[#FF6500]" />
                      {brief.clarification_questions.length} Questions
                    </span>
                  }
                  onCopy={() =>
                    handleCopyText(
                      formatSectionAsText('clarification_questions', brief),
                      'Clarification Questions'
                    )
                  }
                />

                <div className="space-y-3">
                  {brief.clarification_questions.map((q, idx) => (
                    <div
                      key={q.id || idx}
                      className="rounded-xl border border-[#101014]/10 bg-[#F5EDE5]/60 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <select
                            value={q.priority}
                            aria-label="Question priority"
                            onChange={(e) => {
                              const next = [...brief.clarification_questions];
                              next[idx] = { ...q, priority: e.target.value };
                              updateBrief({ clarification_questions: next });
                            }}
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase focus:outline-none cursor-pointer ${
                              PRIORITY_STYLES[q.priority] || PRIORITY_STYLES.important
                            }`}
                          >
                            <option value="critical">Critical</option>
                            <option value="important">Important</option>
                            <option value="optional">Optional</option>
                          </select>
                          <input
                            type="text"
                            value={q.focus_area}
                            aria-label="Question focus area"
                            onChange={(e) => {
                              const next = [...brief.clarification_questions];
                              next[idx] = { ...q, focus_area: e.target.value };
                              updateBrief({ clarification_questions: next });
                            }}
                            className="w-32 rounded-md border border-[#101014]/15 bg-[#FFF8F2] px-2.5 py-0.5 text-xs font-semibold text-[#5C5652] focus:border-[#FF6500] focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          aria-label="Remove question"
                          onClick={() =>
                            updateBrief({
                              clarification_questions: brief.clarification_questions.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="rounded-lg p-1 text-[#5C5652] hover:text-[#D65C55] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <textarea
                        rows={2}
                        value={q.question}
                        onChange={(e) => {
                          const next = [...brief.clarification_questions];
                          next[idx] = { ...q, question: e.target.value };
                          updateBrief({ clarification_questions: next });
                        }}
                        className="w-full rounded-lg border border-[#101014]/10 bg-[#FFF8F2] px-3 py-2 text-sm text-[#101014] focus:border-[#FF6500] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-[#101014]/10">
                  <input
                    type="text"
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    placeholder="Add a clarification question for the client..."
                    className="flex-1 rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/60 px-4 py-2 text-sm text-[#101014] focus:border-[#FF6500] focus:bg-[#FFF8F2] focus:outline-none"
                  />
                  <select
                    value={newQuestionPriority}
                    onChange={(e) => setNewQuestionPriority(e.target.value)}
                    className="rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/60 px-3 py-2 text-xs font-bold uppercase text-[#101014] focus:border-[#FF6500] focus:outline-none"
                  >
                    <option value="critical">Critical</option>
                    <option value="important">Important</option>
                    <option value="optional">Optional</option>
                  </select>
                  <input
                    type="text"
                    value={newQuestionFocus}
                    onChange={(e) => setNewQuestionFocus(e.target.value)}
                    placeholder="Focus"
                    className="sm:w-28 rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/60 px-3 py-2 text-sm text-[#101014] focus:border-[#FF6500] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newQuestionText.trim()) return;
                      updateBrief({
                        clarification_questions: [
                          ...brief.clarification_questions,
                          {
                            id: `q-custom-${Date.now()}`,
                            question: newQuestionText.trim(),
                            priority: newQuestionPriority,
                            focus_area: newQuestionFocus.trim() || 'Scope',
                          },
                        ],
                      });
                      setNewQuestionText('');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#101014] px-4 py-2 text-xs sm:text-sm font-semibold text-[#FFF8F2] hover:bg-[#FF6500] transition-colors cursor-pointer"
                  >
                    <MessageSquarePlus className="h-4 w-4" />
                    Add Question
                  </button>
                </div>
              </section>

              {/* 8. POTENTIAL CONFLICTS */}
              <section
                id="sec-conflicts"
                className="scroll-mt-36 rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 sm:p-8 shadow-sm"
              >
                <SectionHeader
                  number="08"
                  title="Potential Conflicts"
                  subtitle="Contradictory instructions backed by both supporting quotes—never manufactured."
                  badge={
                    brief.potential_conflicts.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#D65C55]/15 border border-[#D65C55]/40 px-2.5 py-0.5 text-xs font-bold text-[#B83B35]">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {brief.potential_conflicts.length} Conflict(s)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#4D9B75]/15 border border-[#4D9B75]/40 px-2.5 py-0.5 text-xs font-bold text-[#2E7D5B]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Consistent
                      </span>
                    )
                  }
                  onCopy={() =>
                    handleCopyText(
                      formatSectionAsText('potential_conflicts', brief),
                      'Potential Conflicts'
                    )
                  }
                />

                {brief.potential_conflicts.length === 0 ? (
                  <div className="flex items-center gap-3 rounded-xl border border-[#4D9B75]/35 bg-[#4D9B75]/10 p-4 text-sm font-medium text-[#2E7D5B]">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <span>No conflicts detected in the supplied request.</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {brief.potential_conflicts.map((conf, idx) => (
                      <div
                        key={conf.id || idx}
                        className="rounded-xl border border-[#D65C55]/45 bg-[#D65C55]/8 p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-bold text-[#B83B35]">
                            <GitCompare className="h-4 w-4 shrink-0" />
                            <span>Contradictory Instruction Detected</span>
                          </div>
                          <button
                            type="button"
                            aria-label="Remove conflict"
                            onClick={() =>
                              updateBrief({
                                potential_conflicts: brief.potential_conflicts.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="rounded-lg p-1 text-[#5C5652] hover:text-[#D65C55] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          value={conf.summary}
                          onChange={(e) => {
                            const next = [...brief.potential_conflicts];
                            next[idx] = { ...conf, summary: e.target.value };
                            updateBrief({ potential_conflicts: next });
                          }}
                          className="w-full rounded-lg border border-[#D65C55]/30 bg-[#FFF8F2] px-3 py-2 text-sm font-semibold text-[#101014] focus:outline-none"
                        />

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-lg border border-[#D65C55]/30 bg-[#FFF8F2] p-3">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B83B35]">
                              Supporting Quote A
                            </span>
                            <p className="mt-1 text-xs italic text-[#101014]">“{conf.quote_a}”</p>
                          </div>
                          <div className="rounded-lg border border-[#D65C55]/30 bg-[#FFF8F2] p-3">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B83B35]">
                              Supporting Quote B
                            </span>
                            <p className="mt-1 text-xs italic text-[#101014]">“{conf.quote_b}”</p>
                          </div>
                        </div>

                        {conf.impact && (
                          <p className="text-xs text-[#4B4643]">
                            <span className="font-bold">Resolution needed:</span> {conf.impact}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 9. CUSTOM TEAM NOTES */}
              <section
                id="sec-notes"
                className="scroll-mt-36 rounded-2xl bg-[#FFF8F2] border border-[#101014]/10 p-6 sm:p-8 shadow-sm"
              >
                <SectionHeader
                  number="09"
                  title="Custom Team Notes"
                  subtitle="Internal kickoff notes, technical estimates, or stakeholder context included in copy and exports."
                  badge={
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#101014]/5 px-2.5 py-0.5 text-xs font-semibold text-[#5C5652]">
                      <Layers className="h-3.5 w-3.5 text-[#FF6500]" />
                      Synced to PDF & DOCX
                    </span>
                  }
                  onCopy={() =>
                    handleCopyText(formatSectionAsText('custom_notes', brief), 'Team Notes')
                  }
                />

                <textarea
                  rows={4}
                  value={brief.custom_notes || ''}
                  onChange={(e) => updateBrief({ custom_notes: e.target.value })}
                  placeholder="Add architecture notes, sprint assumptions, internal risks, or call follow-ups..."
                  className="w-full rounded-xl border border-[#101014]/15 bg-[#F5EDE5]/60 p-4 text-sm text-[#101014] placeholder:text-[#7A736E] focus:border-[#FF6500] focus:bg-[#FFF8F2] focus:outline-none"
                />
              </section>
            </div>
          </div>
        </motion.div>
      )}

      <SaveProjectModal
        isOpen={showSaveModal}
        initialTitle={brief?.project_title || ''}
        initialStatus={activeProject?.status || 'draft'}
        isSaving={isSavingProject}
        onClose={() => setShowSaveModal(false)}
        onConfirm={handleCreateProjectConfirm}
      />
    </div>
  );
}
