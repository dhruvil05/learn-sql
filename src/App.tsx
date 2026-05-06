import { useState, useCallback, useEffect, useRef } from 'react';
import { phases, flatTopics } from '@/data/topics';
import Sidebar from '@/components/Sidebar';
import SQLPlayground from '@/components/SQLPlayground';
import TopicSection from '@/components/TopicSection';
import HeroSection from '@/sections/HeroSection';
import { Database, Terminal, GraduationCap } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function App() {
  const [activeTopicId, setActiveTopicId] = useState(flatTopics[0]?.id || '');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [playgroundOpen, setPlaygroundOpen] = useState(false);
  const [playgroundQuery, setPlaygroundQuery] = useState('');
  const [playgroundMinimized, setPlaygroundMinimized] = useState(false);
  const [completedExercises, setCompletedExercises] = useState<Set<string>>(new Set());
  const [scrolled, setScrolled] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  // Track scroll position for header styling
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // IntersectionObserver for tracking active topic
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setActiveTopicId(entry.target.id);
          }
        });
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: 0 }
    );

    const sections = document.querySelectorAll('[id^="phase-"] [id]');
    sections.forEach(section => {
      if (flatTopics.some(t => t.id === section.id)) {
        observer.observe(section);
      }
    });

    return () => observer.disconnect();
  }, []);

  const handleTopicClick = useCallback((topicId: string) => {
    setActiveTopicId(topicId);
    const element = document.getElementById(topicId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleStartLearning = useCallback(() => {
    const firstTopic = flatTopics[0];
    if (firstTopic) {
      handleTopicClick(firstTopic.id);
    }
  }, [handleTopicClick]);

  const handleOpenPlayground = useCallback((query?: string) => {
    if (query) {
      setPlaygroundQuery(query);
    }
    setPlaygroundOpen(true);
    setPlaygroundMinimized(false);
  }, []);

  const handleClosePlayground = useCallback(() => {
    setPlaygroundOpen(false);
    setPlaygroundMinimized(false);
  }, []);

  const handleMinimizePlayground = useCallback(() => {
    setPlaygroundMinimized(prev => !prev);
  }, []);

  const handleExerciseComplete = useCallback((topicId: string, exerciseId: string) => {
    setCompletedExercises(prev => {
      const next = new Set(prev);
      const key = `${topicId}-${exerciseId}`;
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const progressPercent = Math.round((completedExercises.size / flatTopics.reduce((acc, t) => acc + (t.exercises?.length || 0), 0 || 1)) * 100);

  return (
    <div className="min-h-screen bg-[#fafafa]">
      {/* Sidebar */}
      <Sidebar
        activeTopicId={activeTopicId}
        onTopicClick={handleTopicClick}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(prev => !prev)}
      />

      {/* Main content area */}
      <div className="lg:ml-[280px] min-h-screen">
        {/* Floating Header */}
        <header
          className={`
            fixed top-0 right-0 left-0 lg:left-[280px] z-30 transition-all duration-300
            ${scrolled
              ? 'bg-white/80 backdrop-blur-md border-b border-[#e5e5e5] shadow-sm'
              : 'bg-transparent'
            }
          `}
        >
          <div className="flex items-center justify-between h-14 px-6">
            <div className="flex items-center gap-4">
              {/* Spacer for mobile hamburger */}
              <div className="w-8 lg:hidden" />
              <div className="hidden sm:flex items-center gap-2 text-xs text-[#737373]">
                <GraduationCap size={14} />
                <span className="font-medium">{flatTopics.find(t => t.id === activeTopicId)?.phaseName || 'Get Started'}</span>
                <span className="text-[#d4d4d4]">/</span>
                <span>{flatTopics.find(t => t.id === activeTopicId)?.title || 'SQL Learn'}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Progress indicator */}
              <div className="hidden md:flex items-center gap-2">
                <div className="w-24 h-1.5 bg-[#f3f4f6] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#163e3a] rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(5, progressPercent)}%` }}
                  />
                </div>
                <span className="text-xs text-[#737373] font-medium">{progressPercent}%</span>
              </div>

              <button
                onClick={() => handleOpenPlayground()}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#163e3a]
                         bg-white border border-[#e5e5e5] rounded-lg hover:bg-[#f3f4f6]
                         transition-colors shadow-sm"
              >
                <Terminal size={16} />
                <span className="hidden sm:inline">SQL Playground</span>
              </button>
            </div>
          </div>
        </header>

        {/* Content */}
        <main ref={mainRef} className="pt-14">
          {/* Hero */}
          <HeroSection
            onStartLearning={handleStartLearning}
            onOpenPlayground={() => handleOpenPlayground()}
          />

          {/* Phase Sections */}
          <div className="max-w-4xl mx-auto px-6 py-16">
            {phases.map(phase => (
              <div key={phase.id} id={phase.id} className="mb-24">
                {/* Phase Header */}
                <div className="mb-12 pb-6 border-b-2 border-[#163e3a]">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-[#163e3a] flex items-center justify-center">
                      <Database size={18} className="text-white" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-[#737373] uppercase tracking-wider">
                        Phase {phase.index}
                      </span>
                      <h2 className="text-2xl md:text-3xl font-bold text-[#1a1a1a] tracking-tight">
                        {phase.title}
                      </h2>
                    </div>
                  </div>
                  <p className="text-[#525252] text-base ml-[52px]">{phase.description}</p>
                </div>

                {/* Topics */}
                <div>
                  {phase.topics.map(topic => (
                    <TopicSection
                      key={topic.id}
                      topic={topic}
                      onOpenPlayground={handleOpenPlayground}
                      onExerciseComplete={handleExerciseComplete}
                      completedExercises={completedExercises}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <footer className="border-t border-[#e5e5e5] bg-white">
            <div className="max-w-4xl mx-auto px-6 py-12">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-lg bg-[#163e3a] flex items-center justify-center">
                  <Database size={16} className="text-white" />
                </div>
                <span className="font-bold text-lg text-[#1a1a1a]">SQL Learn</span>
              </div>
              <p className="text-sm text-[#737373] max-w-lg">
                An interactive learning platform designed to transform SQL documentation into
                hands-on, engaging experiences. Built for beginners ready to become experts.
              </p>
              <div className="mt-6 pt-6 border-t border-[#e5e5e5] flex items-center justify-between">
                <p className="text-xs text-[#737373]">
                  Based on SQL Complete Reference &amp; Learning Guide
                </p>
                <p className="text-xs text-[#737373]">
                  {flatTopics.length} topics &middot; {flatTopics.reduce((a, t) => a + (t.exercises?.length || 0), 0)} exercises
                </p>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* SQL Playground */}
      <SQLPlayground
        initialQuery={playgroundQuery}
        isOpen={playgroundOpen}
        onClose={handleClosePlayground}
        onMinimize={handleMinimizePlayground}
        isMinimized={playgroundMinimized}
      />
    </div>
  );
}

export default App;
