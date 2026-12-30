export default function BriefSectionNav({ brief }) {
  const completedCount = brief.deliverables?.filter((d) => d.completed).length || 0;
  const totalDeliverables = brief.deliverables?.length || 0;

  const links = [
    { id: 'sec-overview', label: '1. Overview', count: null },
    { id: 'sec-requirements', label: '2. Requirements', count: brief.confirmed_requirements?.length || 0 },
    { id: 'sec-unclear', label: '3. Unclear', count: brief.unclear_wording?.length || 0 },
    { id: 'sec-missing', label: '4. Missing', count: brief.missing_decisions?.length || 0 },
    { id: 'sec-original', label: '5. Original', count: null },
    {
      id: 'sec-deliverables',
      label: '6. Deliverables',
      count: `${completedCount}/${totalDeliverables}`,
    },
    { id: 'sec-questions', label: '7. Questions', count: brief.clarification_questions?.length || 0 },
    { id: 'sec-conflicts', label: '8. Conflicts', count: brief.potential_conflicts?.length || 0 },
    { id: 'sec-notes', label: 'Notes', count: null },
  ];

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="sticky top-[67px] sm:top-[69px] z-30 border-y border-[#353139] bg-[#101014]/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 overflow-x-auto py-3 no-scrollbar">
          {links.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#353139] bg-[#19191F] px-3 py-1.5 text-xs font-medium text-[#FFF8F2] transition-colors hover:border-[#FF6500] hover:text-[#FF7900] cursor-pointer"
            >
              <span>{item.label}</span>
              {item.count !== null && (
                <span className="rounded bg-[#101014] px-1.5 py-0.5 font-mono text-[11px] text-[#FF7900]">
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
