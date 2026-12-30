import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FolderOpen,
  FolderPlus,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { deleteProject, listProjects, updateProject } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGES = {
  draft: { label: 'Draft', className: 'border-[#A9A3A0]/40 bg-[#A9A3A0]/15 text-[#F5EDE5]' },
  in_review: { label: 'In Review', className: 'border-[#E5A13D]/50 bg-[#E5A13D]/15 text-[#E5A13D]' },
  approved: { label: 'Approved', className: 'border-[#4D9B75]/50 bg-[#4D9B75]/15 text-[#4D9B75]' },
  archived: { label: 'Archived', className: 'border-[#353139] bg-[#101014] text-[#A9A3A0]' },
};

const FILTER_TABS = [
  { value: 'all', label: 'All Projects' },
  { value: 'draft', label: 'Draft' },
  { value: 'in_review', label: 'In Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'archived', label: 'Archived' },
];

function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ProjectsPage({
  onOpenProject,
  onCreateNew,
  showToast,
}) {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('updated_desc');

  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameStatus, setRenameStatus] = useState('draft');
  const [renaming, setRenaming] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listProjects({
        search,
        status: statusFilter,
        sort: sortBy,
      });
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load your saved projects.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProjects();
    }, search ? 200 : 0);
    return () => clearTimeout(timer);
  }, [loadProjects, search]);

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renameTarget) return;
    const cleaned = renameValue.trim();
    if (!cleaned) return;
    setRenaming(true);
    try {
      await updateProject(renameTarget.id, { title: cleaned, status: renameStatus });
      showToast(`Updated “${cleaned}”.`);
      setRenameTarget(null);
      await loadProjects();
    } catch (err) {
      showToast(err.message || 'Failed to rename project.', 'error');
    } finally {
      setRenaming(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(deleteTarget.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      showToast(`Deleted “${deleteTarget.title}”.`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || 'Failed to delete project.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const isFiltered = Boolean(search.trim()) || statusFilter !== 'all';

  return (
    <div className="min-h-[calc(100vh-70px)] bg-[#101014] hero-grid-bg py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#353139] bg-[#19191F] px-3 py-1 text-xs font-medium text-[#FF7900] mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Personal Cloud Workspace</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#FFF8F2]">
              My Projects
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[#A9A3A0]">
              {user?.full_name ? `Welcome back, ${user.full_name}. ` : ''}
              Manage, reopen, and update your saved BriefReady project briefs.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FF6500] px-5 py-3 text-sm font-bold text-[#FFF8F2] orange-glow transition-all hover:bg-[#FF7900] hover:-translate-y-0.5 cursor-pointer"
          >
            <FolderPlus className="h-4 w-4" />
            Create New Project
          </button>
        </div>

        {/* Search, Filter & Sort Controls */}
        <div className="mb-7 rounded-2xl border border-[#353139] bg-[#19191F]/90 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A9A3A0]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects by title, summary, or original request..."
                className="w-full rounded-xl border border-[#353139] bg-[#101014] pl-10 pr-4 py-2.5 text-sm text-[#FFF8F2] placeholder:text-[#6E6866] focus:border-[#FF6500] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20"
              />
            </div>

            <select
              value={sortBy}
              aria-label="Sort projects"
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-[#353139] bg-[#101014] px-4 py-2.5 text-sm text-[#FFF8F2] focus:border-[#FF6500] focus:outline-none cursor-pointer"
            >
              <option value="updated_desc">Recently Updated</option>
              <option value="created_desc">Newest Created</option>
              <option value="updated_asc">Oldest Updated</option>
              <option value="title_asc">Title (A–Z)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'border-[#FF6500] bg-[#FF6500]/15 text-[#FF7900]'
                      : 'border-[#353139] bg-[#101014] text-[#A9A3A0] hover:text-[#FFF8F2] hover:border-[#A9A3A0]/50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#D65C55]/50 bg-[#19191F] p-5 text-sm text-[#FFF8F2]"
          >
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 shrink-0 text-[#D65C55]" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadProjects}
              className="self-start sm:self-auto rounded-lg border border-[#353139] bg-[#101014] px-3.5 py-1.5 text-xs font-semibold hover:border-[#FF6500] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-2xl border border-[#353139] bg-[#19191F]/60 p-6"
              >
                <div className="h-4 w-20 rounded bg-[#353139]/70" />
                <div className="mt-4 h-6 w-3/4 rounded bg-[#353139]/70" />
                <div className="mt-3 h-4 w-full rounded bg-[#353139]/40" />
                <div className="mt-2 h-4 w-2/3 rounded bg-[#353139]/40" />
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          /* Empty State */
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-dashed border-[#353139] bg-[#19191F]/60 px-6 py-16 text-center"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF6500]/15 border border-[#FF6500]/35 text-[#FF7900]">
              <FolderOpen className="h-7 w-7" />
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#FFF8F2]">
              {isFiltered ? 'No matching projects found' : 'No saved projects yet'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#A9A3A0]">
              {isFiltered
                ? 'Try adjusting your search query or clearing the status filter.'
                : 'Generate your first AI-analyzed project brief and save it here to edit, track decisions, and revisit anytime.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {isFiltered && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                  }}
                  className="rounded-xl border border-[#353139] bg-[#101014] px-5 py-2.5 text-sm font-semibold text-[#FFF8F2] hover:border-[#FF6500] cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={onCreateNew}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6500] px-6 py-3 text-sm font-bold text-[#FFF8F2] orange-glow hover:bg-[#FF7900] transition-all cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Generate Brief
              </button>
            </div>
          </motion.div>
        ) : (
          /* Project Cards Grid */
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {projects.map((project, idx) => {
                const badge = STATUS_BADGES[project.status] || STATUS_BADGES.draft;
                const progressPct = project.deliverables_total
                  ? Math.round((project.deliverables_completed / project.deliverables_total) * 100)
                  : 0;

                return (
                  <motion.article
                    key={project.id}
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.2) }}
                    className="group flex flex-col justify-between rounded-2xl border border-[#353139] bg-[#19191F] p-6 transition-all duration-200 hover:border-[#FF6500]/65 hover:shadow-xl hover:shadow-[#FF6500]/10"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#A9A3A0]">
                          {project.analysis_mode === 'demo' ? 'Demo' : 'Gemini AI'}
                        </span>
                      </div>

                      <h2
                        onClick={() => onOpenProject(project.id)}
                        className="cursor-pointer font-display text-lg font-extrabold text-[#FFF8F2] line-clamp-2 group-hover:text-[#FF7900] transition-colors"
                      >
                        {project.title}
                      </h2>

                      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#A9A3A0] line-clamp-3">
                        {project.short_description}
                      </p>

                      {/* Metrics */}
                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl border border-[#353139] bg-[#101014] px-3 py-2">
                          <div className="flex items-center gap-1.5 text-[11px] text-[#A9A3A0]">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#4D9B75]" />
                            Requirements
                          </div>
                          <div className="mt-0.5 font-display text-lg font-bold text-[#FFF8F2]">
                            {project.requirements_count}
                          </div>
                        </div>
                        <div className="rounded-xl border border-[#353139] bg-[#101014] px-3 py-2">
                          <div className="flex items-center gap-1.5 text-[11px] text-[#A9A3A0]">
                            <AlertTriangle className="h-3.5 w-3.5 text-[#FF7900]" />
                            Pending Decisions
                          </div>
                          <div className="mt-0.5 font-display text-lg font-bold text-[#FFF8F2]">
                            {project.pending_decisions_count}
                          </div>
                        </div>
                      </div>

                      {/* Deliverables progress */}
                      {project.deliverables_total > 0 && (
                        <div className="mt-3.5">
                          <div className="flex items-center justify-between text-[11px] text-[#A9A3A0] mb-1">
                            <span>Deliverables</span>
                            <span className="font-mono text-[#FFF8F2]">
                              {project.deliverables_completed}/{project.deliverables_total} ({progressPct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#101014]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#FF6500] to-[#4D9B75] transition-all"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-5 border-t border-[#353139] pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-[#A9A3A0] mb-3.5">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Created {formatDate(project.created_at)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Updated {formatDate(project.updated_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProject(project.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6500] px-3 py-2 text-xs font-bold text-[#FFF8F2] hover:bg-[#FF7900] transition-colors cursor-pointer"
                        >
                          Open & Edit
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Rename ${project.title}`}
                          title="Rename or change status"
                          onClick={() => {
                            setRenameTarget(project);
                            setRenameValue(project.title);
                            setRenameStatus(project.status);
                          }}
                          className="rounded-xl border border-[#353139] bg-[#101014] p-2 text-[#A9A3A0] hover:border-[#FF6500] hover:text-[#FFF8F2] transition-colors cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${project.title}`}
                          title="Delete project"
                          onClick={() => setDeleteTarget(project)}
                          className="rounded-xl border border-[#353139] bg-[#101014] p-2 text-[#A9A3A0] hover:border-[#D65C55] hover:text-[#D65C55] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Rename / Status Modal */}
      <AnimatePresence>
        {renameTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={renaming ? undefined : () => setRenameTarget(null)}
              className="absolute inset-0 bg-[#0A0A0D]/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative w-full max-w-md rounded-3xl border border-[#353139] bg-[#19191F] p-6 text-[#FFF8F2] shadow-2xl"
            >
              <button
                type="button"
                disabled={renaming}
                onClick={() => setRenameTarget(null)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-lg p-1.5 text-[#A9A3A0] hover:text-[#FFF8F2] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <h3 className="font-display text-lg font-extrabold">Rename / Update Status</h3>
              <form onSubmit={handleRenameSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5">
                    Project Title
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={255}
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    className="w-full rounded-xl border border-[#353139] bg-[#101014] px-4 py-2.5 text-sm text-[#FFF8F2] focus:border-[#FF6500] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A9A3A0] mb-1.5">
                    Status
                  </label>
                  <select
                    value={renameStatus}
                    onChange={(e) => setRenameStatus(e.target.value)}
                    className="w-full rounded-xl border border-[#353139] bg-[#101014] px-4 py-2.5 text-sm text-[#FFF8F2] focus:border-[#FF6500] focus:outline-none"
                  >
                    <option value="draft">Draft</option>
                    <option value="in_review">In Review</option>
                    <option value="approved">Approved</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={renaming}
                    onClick={() => setRenameTarget(null)}
                    className="rounded-xl border border-[#353139] bg-[#101014] px-4 py-2 text-xs font-semibold text-[#FFF8F2] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={renaming}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6500] px-4 py-2 text-xs font-bold text-[#FFF8F2] hover:bg-[#FF7900] disabled:opacity-60 cursor-pointer"
                  >
                    {renaming && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={deleting ? undefined : () => setDeleteTarget(null)}
              className="absolute inset-0 bg-[#0A0A0D]/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative w-full max-w-md rounded-3xl border border-[#D65C55]/45 bg-[#19191F] p-6 text-[#FFF8F2] shadow-2xl"
            >
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D65C55]/15 text-[#D65C55]">
                <Trash2 className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-extrabold">Delete project permanently?</h3>
              <p className="mt-2 text-sm text-[#A9A3A0]">
                Are you sure you want to delete{' '}
                <span className="font-semibold text-[#FFF8F2]">“{deleteTarget.title}”</span>? This removes all saved brief sections and cannot be undone.
              </p>
              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border border-[#353139] bg-[#101014] px-4 py-2 text-xs font-semibold text-[#FFF8F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D65C55] px-4 py-2 text-xs font-bold text-[#FFF8F2] hover:bg-[#e06a63] disabled:opacity-60 cursor-pointer"
                >
                  {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Delete Project
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
