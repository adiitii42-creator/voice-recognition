import React, { useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, ShieldAlert, XCircle } from 'lucide-react';
import {
  EDUCATION_TOPICS,
  INTERACTIVE_SCENARIOS,
  QUIZ_QUESTIONS,
} from '../data/awarenessData';

interface ScamAwarenessViewProps {
  completedTopicIds: string[];
  completedScenarioIds: string[];
  quizAnswers: Record<string, number>;
  awarenessScore: number;
  onMarkTopicRead: (topicId: string) => void;
  onCompleteScenario: (scenarioId: string) => void;
  onAnswerQuiz: (questionId: string, optionIndex: number) => void;
}

type AwarenessTab = 'library' | 'scenarios' | 'quiz';

export const ScamAwarenessView: React.FC<ScamAwarenessViewProps> = ({
  completedTopicIds,
  completedScenarioIds,
  quizAnswers,
  awarenessScore,
  onMarkTopicRead,
  onCompleteScenario,
  onAnswerQuiz,
}) => {
  const [activeTab, setActiveTab] = useState<AwarenessTab>('library');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(EDUCATION_TOPICS[0].id);
  const [scenarioSelections, setScenarioSelections] = useState<Record<string, string>>({});

  const activeTopic =
    EDUCATION_TOPICS.find((t) => t.id === selectedTopicId) || EDUCATION_TOPICS[0];

  const quizCorrectCount = QUIZ_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Score Progress */}
      <div className="glass-surface rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Scam Awareness &amp; Family Defense Training
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Complete guides, practice fictional emergency calls, and pass the quiz to strengthen
            your Security Awareness Score.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <p className="text-xs text-slate-400">Awareness Score</p>
            <p className="font-mono text-xl font-semibold tabular-nums text-blue-300">
              {awarenessScore}%
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#050814] border border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'library'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Guides ({completedTopicIds.length}/{EDUCATION_TOPICS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scenarios')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'scenarios'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Simulations ({completedScenarioIds.length}/{INTERACTIVE_SCENARIOS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'quiz'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Quiz ({quizCorrectCount}/{QUIZ_QUESTIONS.length})
            </button>
          </div>
        </div>
      </div>

      {/* Tab 1: Educational Library */}
      {activeTab === 'library' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 glass-surface rounded-xl p-3 space-y-1">
            {EDUCATION_TOPICS.map((topic, idx) => {
              const isSelected = topic.id === activeTopic.id;
              const isRead = completedTopicIds.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    setSelectedTopicId(topic.id);
                    onMarkTopicRead(topic.id);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-left text-xs sm:text-sm transition-colors ${
                    isSelected
                      ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                      : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <span className="truncate font-medium">
                    0{idx + 1}. {topic.title}
                  </span>
                  {isRead && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          <article className="lg:col-span-8 glass-surface rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-blue-400 text-xs font-medium">
                  <BookOpen className="w-4 h-4" />
                  <span>Voice Security Guide</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-50">
                  {activeTopic.title}
                </h3>
              </div>
              {!completedTopicIds.includes(activeTopic.id) && (
                <button
                  type="button"
                  onClick={() => onMarkTopicRead(activeTopic.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 whitespace-nowrap"
                >
                  Mark Completed
                </button>
              )}
            </div>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {activeTopic.summary}
            </p>

            <div className="pt-4 border-t border-slate-800/80 space-y-3">
              <h4 className="text-xs font-semibold text-slate-400">Key Takeaways</h4>
              <ul className="space-y-3 text-sm text-slate-200 leading-relaxed">
                {activeTopic.keyPoints.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono text-xs text-blue-400 mt-1">0{idx + 1}.</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </div>
      )}

      {/* Tab 2: Interactive Scenario Simulations */}
      {activeTab === 'scenarios' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {INTERACTIVE_SCENARIOS.map((scenario) => {
            const chosenId = scenarioSelections[scenario.id];
            const chosenObj = scenario.choices.find((c) => c.id === chosenId);

            return (
              <div key={scenario.id} className="glass-surface rounded-xl p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>{scenario.channel}</span>
                    {completedScenarioIds.includes(scenario.id) && (
                      <span className="text-emerald-400 font-medium">Practiced</span>
                    )}
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-100">
                    {scenario.title}
                  </h3>
                  <p className="text-xs text-slate-400">{scenario.callerClaim}</p>
                  <blockquote className="rounded-lg bg-[#050814]/80 border border-slate-800 p-3.5 text-sm text-slate-200 italic leading-relaxed">
                    {scenario.quote}
                  </blockquote>
                </div>

                <div className="space-y-2 pt-2">
                  <p className="text-xs font-medium text-slate-400">How do you respond?</p>
                  {scenario.choices.map((choice) => {
                    const isPicked = chosenId === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => {
                          setScenarioSelections((prev) => ({
                            ...prev,
                            [scenario.id]: choice.id,
                          }));
                          if (choice.isSafe) {
                            onCompleteScenario(scenario.id);
                          }
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors ${
                          isPicked
                            ? choice.isSafe
                              ? 'bg-emerald-950/30 border-emerald-500/45 text-emerald-200'
                              : 'bg-red-950/30 border-red-500/45 text-red-200'
                            : 'bg-[#050814]/60 border-slate-800 hover:border-slate-600 text-slate-200'
                        }`}
                      >
                        {choice.label}
                      </button>
                    );
                  })}

                  {chosenObj && (
                    <div
                      className={`mt-2 rounded-lg p-3 text-xs leading-relaxed flex items-start gap-2 ${
                        chosenObj.isSafe
                          ? 'bg-emerald-950/25 text-emerald-200 border border-emerald-500/30'
                          : 'bg-red-950/25 text-red-200 border border-red-500/30'
                      }`}
                    >
                      {chosenObj.isSafe ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      )}
                      <span>{chosenObj.feedback}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Interactive Scam Detection Quiz */}
      {activeTab === 'quiz' && (
        <div className="space-y-5 max-w-4xl">
          {QUIZ_QUESTIONS.map((q, qIdx) => {
            const selectedIdx = quizAnswers[q.id];
            const hasAnswered = typeof selectedIdx === 'number';
            const isCorrect = selectedIdx === q.correctIndex;

            return (
              <div key={q.id} className="glass-surface rounded-xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <HelpCircle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <h3 className="font-display text-base font-semibold text-slate-100">
                    0{qIdx + 1}. {q.question}
                  </h3>
                </div>

                <div className="space-y-2 pl-0 sm:pl-8">
                  {q.options.map((option, optIdx) => {
                    const isSelected = selectedIdx === optIdx;
                    const showCorrectHighlight = hasAnswered && optIdx === q.correctIndex;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => onAnswerQuiz(q.id, optIdx)}
                        className={`w-full text-left px-4 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors ${
                          showCorrectHighlight
                            ? 'bg-emerald-950/30 border-emerald-500/45 text-emerald-200'
                            : isSelected && !isCorrect
                            ? 'bg-red-950/30 border-red-500/45 text-red-200'
                            : 'bg-[#050814]/65 border-slate-800 hover:border-slate-600 text-slate-200'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}

                  {hasAnswered && (
                    <div
                      className={`mt-3 rounded-lg p-3 text-xs leading-relaxed flex items-start gap-2 ${
                        isCorrect
                          ? 'bg-emerald-950/25 text-emerald-200 border border-emerald-500/30'
                          : 'bg-amber-950/25 text-amber-200 border border-amber-500/30'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      )}
                      <span>{q.explanation}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
