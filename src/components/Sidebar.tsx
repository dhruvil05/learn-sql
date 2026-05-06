import { useState, useCallback } from 'react';
import { phases, flatTopics } from '@/data/topics';
import { ChevronRight, ChevronDown, Database, Menu, X } from 'lucide-react';

interface SidebarProps {
  activeTopicId: string;
  onTopicClick: (topicId: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const Sidebar = ({ activeTopicId, onTopicClick, isOpen, onToggle }: SidebarProps) => {
  const [expandedPhases, setExpandedPhases] = useState<Set<string>>(() => {
    const set = new Set<string>();
    phases.forEach(p => set.add(p.id));
    return set;
  });

  const togglePhase = useCallback((phaseId: string) => {
    setExpandedPhases(prev => {
      const next = new Set(prev);
      if (next.has(phaseId)) {
        next.delete(phaseId);
      } else {
        next.add(phaseId);
      }
      return next;
    });
  }, []);

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={onToggle}
        className="fixed top-4 left-4 z-50 lg:hidden w-10 h-10 flex items-center justify-center rounded-lg bg-white shadow-md border border-[#e5e5e5]"
        aria-label="Toggle menu"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-30 lg:hidden"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-full w-[280px] bg-white border-r border-[#e5e5e5] z-40
          transition-transform duration-300 ease-out
          lg:translate-x-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          flex flex-col
        `}
      >
        {/* Header */}
        <div className="px-5 py-5 border-b border-[#e5e5e5]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#163e3a] flex items-center justify-center">
              <Database size={16} className="text-white" />
            </div>
            <span className="font-bold text-lg text-[#1a1a1a] tracking-tight">SQL Learn</span>
          </div>
        </div>

        {/* Curriculum Flow */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#737373] mb-3 px-2">
            Curriculum Flow
          </p>

          {phases.map(phase => {
            const isExpanded = expandedPhases.has(phase.id);
            const isActivePhase = phase.topics.some(t => t.id === activeTopicId);

            return (
              <div key={phase.id} className="mb-1">
                <button
                  onClick={() => togglePhase(phase.id)}
                  className={`
                    w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm font-medium transition-colors
                    ${isActivePhase ? 'text-[#163e3a]' : 'text-[#525252]'}
                    hover:bg-[#f3f4f6]
                  `}
                >
                  {isExpanded ? (
                    <ChevronDown size={14} className="shrink-0" />
                  ) : (
                    <ChevronRight size={14} className="shrink-0" />
                  )}
                  <span className="truncate">Phase {phase.index}: {phase.title}</span>
                </button>

                {isExpanded && (
                  <div className="ml-5 mt-0.5 border-l-2 border-[#e5e5e5]">
                    {phase.topics.map(topic => {
                      const isActive = topic.id === activeTopicId;
                      return (
                        <button
                          key={topic.id}
                          onClick={() => {
                            onTopicClick(topic.id);
                            if (window.innerWidth < 1024) onToggle();
                          }}
                          className={`
                            w-full text-left px-3 py-1.5 text-sm rounded-r-lg transition-all duration-150
                            ${isActive
                              ? 'text-[#163e3a] bg-[#f0fdfa] font-medium border-l-2 border-[#163e3a] -ml-[2px]'
                              : 'text-[#737373] hover:text-[#525252] hover:bg-[#f9f9f9]'
                            }
                          `}
                        >
                          {topic.title}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer progress */}
        <div className="px-5 py-4 border-t border-[#e5e5e5]">
          <div className="flex items-center justify-between text-xs text-[#737373] mb-2">
            <span>Your Progress</span>
            <span className="font-medium text-[#163e3a]">
              {flatTopics.length} Topics
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#f3f4f6] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#163e3a] rounded-full transition-all duration-500"
              style={{
                width: `${(phases.findIndex(p => p.topics.some(t => t.id === activeTopicId)) + 1) / phases.length * 100}%`
              }}
            />
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
