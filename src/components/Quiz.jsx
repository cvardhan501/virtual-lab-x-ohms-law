import React, { useState } from 'react';
import { HelpCircle, CheckCircle2, XCircle, RotateCcw, ArrowRight } from 'lucide-react';

const QUIZ_QUESTIONS = [
  {
    id: 1,
    question: "What is the formula for Ohm's Law?",
    options: [
      { key: 'A', text: 'V = I × R' },
      { key: 'B', text: 'V = I + R' },
      { key: 'C', text: 'V = I / R' },
    ],
    correctKey: 'A',
    explanation:
      "Ohm's Law states that voltage (V) across an ideal conductor equals the product of current (I) and resistance (R): V = I × R.",
  },
  {
    id: 2,
    question: 'What happens to current if resistance increases while voltage remains constant?',
    options: [
      { key: 'A', text: 'Current increases.' },
      { key: 'B', text: 'Current decreases.' },
      { key: 'C', text: 'Current remains constant.' },
    ],
    correctKey: 'B',
    explanation:
      'Since I = V / R, when voltage V is constant and resistance R increases, the current I decreases inversely.',
  },
  {
    id: 3,
    question: 'What is the SI unit of resistance?',
    options: [
      { key: 'A', text: 'Volt' },
      { key: 'B', text: 'Ampere' },
      { key: 'C', text: 'Ohm' },
    ],
    correctKey: 'C',
    explanation:
      'Resistance is measured in Ohms (Ω), named after German physicist Georg Simon Ohm. Volts measure voltage and Amperes measure current.',
  },
];

export default function Quiz() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedKey, setSelectedKey] = useState(null);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);

  const currentQuestion = QUIZ_QUESTIONS[currentIndex];
  const hasAnswered = selectedKey !== null;
  const isCorrect = selectedKey === currentQuestion.correctKey;

  const handleSelectOption = (optionKey) => {
    if (hasAnswered) return;
    setSelectedKey(optionKey);
    if (optionKey === currentQuestion.correctKey) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < QUIZ_QUESTIONS.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedKey(null);
    } else {
      setCompleted(true);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedKey(null);
    setScore(0);
    setCompleted(false);
  };

  return (
    <section className="bg-white border border-[#DCE3ED] rounded-lg shadow-sm overflow-hidden">
      <div className="bg-[#10233F] text-white px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#69A7FF]" />
          <h3 className="text-sm font-semibold tracking-wide">Interactive Concept Quiz</h3>
        </div>
        {!completed && (
          <span className="text-xs font-medium text-[#C8D8EE]">
            Question {currentIndex + 1} of {QUIZ_QUESTIONS.length}
          </span>
        )}
      </div>

      <div className="p-5">
        {completed ? (
          <div className="text-center py-4 max-w-md mx-auto">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#EAF3FF] border border-[#C6D8F2] text-[#1769E0] font-bold text-lg mb-3">
              {score}/{QUIZ_QUESTIONS.length}
            </div>
            <h4 className="text-lg font-bold text-[#10233F]">Quiz Complete</h4>
            <p className="text-sm text-[#66758A] mt-1">
              You scored <strong className="text-[#172B4D]">{score}</strong> out of{' '}
              <strong className="text-[#172B4D]">{QUIZ_QUESTIONS.length}</strong> (
              {Math.round((score / QUIZ_QUESTIONS.length) * 100)}%).
            </p>
            <p className="text-xs text-[#18365B] bg-[#EAF3FF] border border-[#C6D8F2] rounded-md px-3.5 py-2.5 mt-4">
              {score === QUIZ_QUESTIONS.length
                ? "Excellent work! You have mastered the core principles of Ohm's Law."
                : "Review the Knowledge Hub concepts above or revisit the Circuit Simulator, then try again."}
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold bg-[#1769E0] hover:bg-[#145BC4] text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart Quiz</span>
            </button>
          </div>
        ) : (
          <div>
            <h4 className="text-base font-semibold text-[#10233F] mb-3.5">
              {currentQuestion.id}. {currentQuestion.question}
            </h4>

            <div className="space-y-2.5">
              {currentQuestion.options.map((option) => {
                const isSelected = selectedKey === option.key;
                const isRightOption = option.key === currentQuestion.correctKey;

                let optionClasses =
                  'bg-white border-[#DCE3ED] hover:bg-[#F5F7FA] hover:border-[#1769E0] text-[#172B4D]';

                if (hasAnswered) {
                  if (isRightOption) {
                    optionClasses = 'bg-[#EAF8F1] border-[#19A66A] text-[#10233F]';
                  } else if (isSelected && !isRightOption) {
                    optionClasses = 'bg-[#FDF0F0] border-[#D64545] text-[#10233F]';
                  } else {
                    optionClasses = 'bg-[#F5F7FA] border-[#DCE3ED] text-[#66758A]';
                  }
                }

                return (
                  <button
                    key={option.key}
                    type="button"
                    disabled={hasAnswered}
                    onClick={() => handleSelectOption(option.key)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-md border text-sm font-medium text-left transition-colors ${optionClasses}`}
                  >
                    <span>
                      <strong className="mr-2">{option.key}.</strong>
                      {option.text}
                    </span>
                    {hasAnswered && isRightOption && (
                      <CheckCircle2 className="w-4 h-4 text-[#19A66A] shrink-0" />
                    )}
                    {hasAnswered && isSelected && !isRightOption && (
                      <XCircle className="w-4 h-4 text-[#D64545] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {hasAnswered && (
              <div className="mt-4">
                <div
                  className={`rounded-md border px-4 py-3 text-xs leading-relaxed ${
                    isCorrect
                      ? 'bg-[#EAF8F1] border-[#BDE8D2] text-[#125B3B]'
                      : 'bg-[#FDF0F0] border-[#F2C6C6] text-[#7D2424]'
                  }`}
                >
                  <div className="font-bold mb-0.5">
                    {isCorrect
                      ? 'Correct!'
                      : `Incorrect — the correct answer is ${currentQuestion.correctKey}.`}
                  </div>
                  <p>{currentQuestion.explanation}</p>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold bg-[#1769E0] hover:bg-[#145BC4] text-white transition-colors"
                  >
                    <span>
                      {currentIndex + 1 < QUIZ_QUESTIONS.length
                        ? 'Next Question'
                        : 'View Final Score'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
