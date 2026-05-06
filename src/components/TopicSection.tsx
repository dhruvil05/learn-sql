import { useRef, useEffect, useState } from 'react';
import type { Topic, Exercise } from '@/data/topics';
import SyntaxHighlighter from './SyntaxHighlighter';
import { Lightbulb, AlertTriangle, Sparkles, CheckCircle, Circle, ChevronRight, BookOpen, Zap } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface TopicSectionProps {
  topic: Topic;
  onOpenPlayground: (query: string) => void;
  onExerciseComplete: (topicId: string, exerciseId: string) => void;
  completedExercises: Set<string>;
}

const DifficultyBadge = ({ level }: { level: string }) => {
  const colors: Record<string, string> = {
    Easy: 'bg-green-50 text-green-700 border-green-200',
    Medium: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    Hard: 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${colors[level] || colors.Easy}`}>
      {level}
    </span>
  );
};

const ExerciseCard = ({
  exercise,
  isCompleted,
  onComplete,
  onOpenPlayground,
}: {
  exercise: Exercise;
  topicId: string;
  isCompleted: boolean;
  onComplete: () => void;
  onOpenPlayground: (query: string) => void;
}) => {
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  return (
    <div className="border border-[#e5e5e5] rounded-lg p-5 bg-white hover:shadow-sm transition-shadow">
      <div className="flex items-start gap-3">
        <button
          onClick={onComplete}
          className="mt-0.5 shrink-0 transition-colors"
        >
          {isCompleted ? (
            <CheckCircle size={20} className="text-[#10b981]" />
          ) : (
            <Circle size={20} className="text-[#d4d4d4] hover:text-[#163e3a]" />
          )}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <DifficultyBadge level={exercise.difficulty} />
            <span className="text-xs text-[#737373] font-mono">{exercise.id}</span>
          </div>
          <p className="text-sm text-[#1a1a1a] leading-relaxed mb-3">{exercise.question}</p>

          {exercise.hint && (
            <button
              onClick={() => setShowHint(!showHint)}
              className="text-xs text-[#163e3a] font-medium hover:underline mb-2 flex items-center gap-1"
            >
              <Sparkles size={12} />
              {showHint ? 'Hide Hint' : 'Show Hint'}
            </button>
          )}
          {showHint && exercise.hint && (
            <div className="p-3 bg-[#f0fdfa] rounded-lg mb-3 text-xs text-[#115e59]">
              {exercise.hint}
            </div>
          )}

          <button
            onClick={() => setShowSolution(!showSolution)}
            className="text-xs text-[#525252] font-medium hover:text-[#163e3a] mb-2 flex items-center gap-1"
          >
            <ChevronRight size={12} className={`transition-transform ${showSolution ? 'rotate-90' : ''}`} />
            {showSolution ? 'Hide Solution' : 'View Solution'}
          </button>

          {showSolution && (
            <div className="relative">
              <div className="bg-[#f3f4f6] rounded-lg p-4 overflow-x-auto">
                <SyntaxHighlighter code={exercise.solution} />
              </div>
              <button
                onClick={() => onOpenPlayground(exercise.solution)}
                className="mt-2 text-xs font-medium text-[#163e3a] hover:underline flex items-center gap-1"
              >
                <Zap size={12} />
                Try in Playground
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const TopicSection = ({
  topic,
  onOpenPlayground,
  onExerciseComplete,
  completedExercises,
}: TopicSectionProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contentRef.current) return;

    const elements = contentRef.current.querySelectorAll('.animate-in');
    elements.forEach((el, i) => {
      gsap.fromTo(el,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          delay: i * 0.05,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            toggleActions: 'play none none none',
          },
        }
      );
    });

    return () => {
      ScrollTrigger.getAll().forEach(st => st.kill());
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id={topic.id}
      className="scroll-mt-20 mb-20"
    >
      {/* Phase badge */}
      <div className="animate-in mb-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#163e3a] bg-[#f0fdfa] px-3 py-1 rounded-full">
          <BookOpen size={12} />
          Phase {topic.phaseIndex}: {topic.phaseName}
        </span>
      </div>

      {/* Title */}
      <h2 className="animate-in text-3xl font-bold text-[#1a1a1a] mb-4 tracking-tight">
        {topic.title}
      </h2>

      {/* Description */}
      <p className="animate-in text-[#525252] text-base leading-relaxed mb-6 max-w-3xl">
        {topic.description}
      </p>

      <div ref={contentRef}>
        {/* Analogy */}
        {topic.analogy && (
          <div className="animate-in p-4 bg-[#f0fdfa] rounded-lg border border-[#ccfbf1] mb-6">
            <div className="flex items-start gap-2.5">
              <Lightbulb size={18} className="text-[#163e3a] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[#115e59] uppercase tracking-wide mb-1">Real-World Analogy</p>
                <p className="text-sm text-[#115e59] leading-relaxed">{topic.analogy}</p>
              </div>
            </div>
          </div>
        )}

        {/* Main content */}
        <div className="animate-in bg-white border border-[#e5e5e5] rounded-lg p-6 mb-6">
          <div className="prose prose-sm max-w-none text-[#525252] leading-relaxed whitespace-pre-wrap">
            {topic.content}
          </div>
        </div>

        {/* Golden Rule */}
        {topic.goldenRule && (
          <div className="animate-in p-4 bg-amber-50 rounded-lg border border-amber-200 mb-6">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">Golden Rule</p>
                <p className="text-sm text-amber-800 leading-relaxed">{topic.goldenRule}</p>
              </div>
            </div>
          </div>
        )}

        {/* Pro Tip */}
        {topic.proTip && (
          <div className="animate-in p-4 bg-[#f0fdfa] rounded-lg border border-[#ccfbf1] mb-6">
            <div className="flex items-start gap-2.5">
              <Sparkles size={18} className="text-[#163e3a] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[#115e59] uppercase tracking-wide mb-1">Pro Tip</p>
                <p className="text-sm text-[#115e59] leading-relaxed">{topic.proTip}</p>
              </div>
            </div>
          </div>
        )}

        {/* Warning */}
        {topic.warning && (
          <div className="animate-in p-4 bg-red-50 rounded-lg border border-red-200 mb-6">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-red-700 uppercase tracking-wide mb-1">Warning</p>
                <p className="text-sm text-red-800 leading-relaxed">{topic.warning}</p>
              </div>
            </div>
          </div>
        )}

        {/* Table */}
        {topic.table && (
          <div className="animate-in mb-6 overflow-x-auto">
            <table className="w-full text-sm border border-[#e5e5e5] rounded-lg overflow-hidden">
              <thead className="bg-[#f3f4f6]">
                <tr>
                  {topic.table.headers.map((h, i) => (
                    <th key={i} className="px-4 py-3 text-left font-semibold text-[#1a1a1a] border-b border-[#e5e5e5]">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {topic.table.rows.map((row, ri) => (
                  <tr key={ri} className="border-b border-[#f3f4f6] last:border-0 hover:bg-[#fafafa] transition-colors">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-4 py-2.5 text-[#525252]">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Code Examples */}
        {topic.examples.length > 0 && (
          <div className="space-y-4 mb-8">
            {topic.examples.map((example, i) => (
              <div key={i} className="animate-in">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-semibold text-[#1a1a1a]">{example.title}</h4>
                </div>
                <div className="relative group bg-[#f3f4f6] rounded-lg overflow-hidden">
                  <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[#e5e5e5]">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
                    <span className="text-xs text-[#737373] ml-2 font-mono">example.sql</span>
                  </div>
                  <div className="p-4 overflow-x-auto">
                    <SyntaxHighlighter code={example.code} />
                  </div>
                  {example.explanation && (
                    <p className="px-4 pb-3 text-xs text-[#737373] italic">{example.explanation}</p>
                  )}
                  <button
                    onClick={() => onOpenPlayground(example.code)}
                    className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100
                             px-3 py-1.5 bg-[#163e3a] text-white text-xs font-medium rounded-md
                             transition-all duration-200 hover:bg-[#1f4f4a] flex items-center gap-1.5"
                  >
                    <Zap size={12} />
                    Try it
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Exercises */}
        {topic.exercises && topic.exercises.length > 0 && (
          <div className="animate-in">
            <h3 className="text-lg font-semibold text-[#1a1a1a] mb-4 flex items-center gap-2">
              <Zap size={18} className="text-[#163e3a]" />
              Practice Exercises
            </h3>
            <div className="space-y-3">
              {topic.exercises.map(exercise => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  topicId={topic.id}
                  isCompleted={completedExercises.has(`${topic.id}-${exercise.id}`)}
                  onComplete={() => onExerciseComplete(topic.id, exercise.id)}
                  onOpenPlayground={onOpenPlayground}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default TopicSection;
;
