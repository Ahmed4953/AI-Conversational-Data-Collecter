/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StrategyResultsDashboard } from '@/src/components/StrategyResultsDashboard';
import { postStrategyAnalysis } from '@/src/lib/strategyWebhook';
import type { StrategyAnalysisResponse, StrategyFormContext } from '@/src/types/strategyAnalysis';
import { 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight, 
  RefreshCcw, 
  Activity,
  ArrowRight,
  Layers,
  BarChart3,
  Cpu
} from 'lucide-react';

interface Question {
  id: string;
  section: 'customer_context' | 'value_proposition' | 'adoption_readiness_arl';
  sectionLabel: string;
  question: string;
  options?: string[];
  inputType: 'text' | 'options' | 'number' | 'boolean';
  validation: (val: any) => boolean;
  errorMessage: string;
}

const QUESTIONS: Question[] = [
  // Step 1: customer_context
  {
    id: 'role',
    section: 'customer_context',
    sectionLabel: 'Customer Context',
    question: "What is your role?",
    options: ["OEM", "Supplier", "Operator", "Investor", "Other"],
    inputType: 'options',
    validation: (val) => ["OEM", "Supplier", "Operator", "Investor", "Other"].includes(val),
    errorMessage: "Please select one of the provided roles."
  },
  {
    id: 'industry',
    section: 'customer_context',
    sectionLabel: 'Customer Context',
    question: "Which industry are you in?",
    inputType: 'text',
    validation: (val) => typeof val === 'string' && val.trim().length > 0,
    errorMessage: "Please provide your industry."
  },
  {
    id: 'time_horizon',
    section: 'customer_context',
    sectionLabel: 'Customer Context',
    question: "What is your strategic time horizon?",
    options: ["2028", "2030", "2035", "2040"],
    inputType: 'options',
    validation: (val) => ["2028", "2030", "2035", "2040"].includes(val),
    errorMessage: "Please select a valid time horizon."
  },
  {
    id: 'strategic_priority',
    section: 'customer_context',
    sectionLabel: 'Customer Context',
    question: "What is your main strategic priority?",
    options: ["Revenue", "Cost", "ESG", "Safety", "Productivity"],
    inputType: 'options',
    validation: (val) => ["Revenue", "Cost", "ESG", "Safety", "Productivity"].includes(val),
    errorMessage: "Please select a strategic priority."
  },
  {
    id: 'risk_appetite',
    section: 'customer_context',
    sectionLabel: 'Customer Context',
    question: "What is your risk appetite?",
    options: ["low", "medium", "high"],
    inputType: 'options',
    validation: (val) => ["low", "medium", "high"].includes(val),
    errorMessage: "Please select low, medium, or high."
  },
  // Step 2: value_proposition
  {
    id: 'offer',
    section: 'value_proposition',
    sectionLabel: 'Value Proposition',
    question: "What does your company offer?",
    inputType: 'text',
    validation: (val) => typeof val === 'string' && val.trim().length > 0,
    errorMessage: "Please describe your offering."
  },
  {
    id: 'target_customer',
    section: 'value_proposition',
    sectionLabel: 'Value Proposition',
    question: "Who are your target customers?",
    inputType: 'text',
    validation: (val) => typeof val === 'string' && val.trim().length > 0,
    errorMessage: "Please specify your target customers."
  },
  {
    id: 'customer_problem_solved',
    section: 'value_proposition',
    sectionLabel: 'Value Proposition',
    question: "What specific problem do you solve for them?",
    inputType: 'text',
    validation: (val) => typeof val === 'string' && val.trim().length > 0,
    errorMessage: "Please describe the problem you solve."
  },
  {
    id: 'usp',
    section: 'value_proposition',
    sectionLabel: 'Value Proposition',
    question: "What makes your offering unique compared to competitors?",
    inputType: 'text',
    validation: (val) => typeof val === 'string' && val.trim().length > 0,
    errorMessage: "Please list your unique selling points."
  },
  // Step 3: adoption_readiness_arl
  {
    id: 'internal_capabilities_score',
    section: 'adoption_readiness_arl',
    sectionLabel: 'Adoption Readiness',
    question: "How would you rate your internal capabilities from 1 to 5?",
    inputType: 'number',
    validation: (val) => Number.isInteger(Number(val)) && Number(val) >= 1 && Number(val) <= 5,
    errorMessage: "Please enter an integer between 1 and 5."
  },
  {
    id: 'dedicated_team_exists',
    section: 'adoption_readiness_arl',
    sectionLabel: 'Adoption Readiness',
    question: "Do you have a dedicated team for this area?",
    options: ["yes", "no"],
    inputType: 'boolean',
    validation: (val) => ["yes", "no"].includes(val.toLowerCase()),
    errorMessage: "Please respond with 'yes' or 'no'."
  },
  {
    id: 'budget_available',
    section: 'adoption_readiness_arl',
    sectionLabel: 'Adoption Readiness',
    question: "Do you have budget available for this?",
    options: ["yes", "no"],
    inputType: 'boolean',
    validation: (val) => ["yes", "no"].includes(val.toLowerCase()),
    errorMessage: "Please respond with 'yes' or 'no'."
  }
];

export default function App() {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [direction, setDirection] = useState(1); // 1 for forward, -1 for backward
  const [userInput, setUserInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lastConfirmation, setLastConfirmation] = useState<string | null>(null);
  const [context, setContext] = useState({
    customer_context: {
      role: "",
      industry: "",
      time_horizon: "",
      strategic_priority: "",
      risk_appetite: ""
    },
    value_proposition: {
      offer: "",
      target_customer: "",
      customer_problem_solved: "",
      usp: ""
    },
    adoption_readiness_arl: {
      internal_capabilities_score: 0,
      dedicated_team_exists: false,
      budget_available: false
    }
  });
  const [isContextComplete, setIsContextComplete] = useState(false);
  const [techToEvaluate, setTechToEvaluate] = useState('');
  const [evaluationResponse, setEvaluationResponse] = useState<StrategyAnalysisResponse | null>(null);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const evaluationAbortRef = useRef<AbortController | null>(null);

  // Auto-clear confirmation after 2 seconds
  useEffect(() => {
    if (lastConfirmation) {
      const timer = setTimeout(() => setLastConfirmation(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [lastConfirmation]);

  useEffect(() => {
    setEvaluationError(null);
  }, [techToEvaluate]);

  useEffect(() => {
    return () => {
      evaluationAbortRef.current?.abort();
    };
  }, []);

  const handleNext = (providedValue?: string) => {
    const valueToProcess = providedValue ?? userInput;
    if (!valueToProcess.trim() && !providedValue) return;

    const currentQuestion = QUESTIONS[currentStepIndex];
    const isValid = currentQuestion.validation(valueToProcess);

    if (!isValid) {
      setError(currentQuestion.errorMessage);
      return;
    }

    setError(null);
    setDirection(1);

    // Process valid value
    let finalValue: any = valueToProcess;
    if (currentQuestion.inputType === 'number') finalValue = parseInt(valueToProcess, 10);
    if (currentQuestion.inputType === 'boolean') finalValue = valueToProcess.toLowerCase() === 'yes';

    // Update context
    const updatedContext = { ...context };
    (updatedContext[currentQuestion.section] as any)[currentQuestion.id] = finalValue;
    setContext(updatedContext);
    
    setLastConfirmation(`Saved: ${valueToProcess}`);

    const nextIndex = currentStepIndex + 1;
    if (nextIndex < QUESTIONS.length) {
      setCurrentStepIndex(nextIndex);
      setUserInput('');
    } else {
      setIsContextComplete(true);
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setDirection(-1);
      setCurrentStepIndex(currentStepIndex - 1);
      setError(null);
    }
  };

  const runEvaluation = async () => {
    const tech = techToEvaluate.trim();
    if (!tech) return;

    evaluationAbortRef.current?.abort();
    const controller = new AbortController();
    evaluationAbortRef.current = controller;

    setIsEvaluating(true);
    setEvaluationError(null);

    const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_URL ?? '';

    try {
      const data = await postStrategyAnalysis(
        webhookUrl,
        context as StrategyFormContext,
        tech,
        { signal: controller.signal }
      );
      if (evaluationAbortRef.current === controller) {
        setEvaluationResponse(data);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Something went wrong while analyzing strategy.';
      setEvaluationError(message);
      setEvaluationResponse(null);
    } finally {
      if (evaluationAbortRef.current === controller) {
        setIsEvaluating(false);
      }
    }
  };

  const reset = () => {
    setDirection(-1);
    setCurrentStepIndex(0);
    setContext({
      customer_context: { role: "", industry: "", time_horizon: "", strategic_priority: "", risk_appetite: "" },
      value_proposition: { offer: "", target_customer: "", customer_problem_solved: "", usp: "" },
      adoption_readiness_arl: { internal_capabilities_score: 0, dedicated_team_exists: false, budget_available: false }
    });
    setIsContextComplete(false);
    setTechToEvaluate('');
    setEvaluationResponse(null);
    setEvaluationError(null);
    setUserInput('');
    setError(null);
  };

  const variants = {
    enter: (direction: number) => ({
      y: 10,
      opacity: 0,
    }),
    center: {
      y: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      y: -10,
      opacity: 0,
    }),
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const itemFadeUp = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.23, 1, 0.32, 1] } }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans selection:bg-black selection:text-white overflow-x-hidden">
      {/* Dynamic Background Animation */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0 bg-[#fafafa]">
        {/* Animated Blobs */}
        <motion.div 
          animate={{
            x: [0, 100, 0],
            y: [0, -50, 0],
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute -top-[10%] -left-[10%] w-[70%] h-[70%] bg-blue-200/30 rounded-full blur-[120px]" 
        />
        <motion.div 
          animate={{
            x: [0, -120, 0],
            y: [0, 150, 0],
            scale: [1, 1.3, 1],
            rotate: [0, -120, 0],
          }}
          transition={{
            duration: 35,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute -bottom-[20%] -right-[15%] w-[80%] h-[80%] bg-purple-200/30 rounded-full blur-[140px]" 
        />
        <motion.div 
          animate={{
            x: [0, 80, 0],
            y: [0, 120, 0],
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-[20%] right-[10%] w-[50%] h-[50%] bg-rose-100/40 rounded-full blur-[100px]" 
        />
        <motion.div 
          animate={{
            x: [0, -50, 0],
            y: [0, -100, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 28,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute bottom-[10%] left-[5%] w-[45%] h-[45%] bg-indigo-100/30 rounded-full blur-[110px]" 
        />

        {/* Texture/Grain Overlay */}
        <div 
          className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay" 
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}
        />
      </div>

      <div className={`relative z-10 ${isContextComplete ? 'max-w-6xl' : 'max-w-2xl'} mx-auto min-h-screen flex flex-col p-4 sm:p-8 items-center transition-all duration-700`}>
        
        {/* Progress bar (top) */}
        {!isContextComplete && (
          <div className="w-full h-1 bg-gray-100 rounded-full mb-12 overflow-hidden mt-8">
            <motion.div 
              className="h-full bg-black shadow-[0_0_10px_rgba(0,0,0,0.1)]"
              initial={{ width: 0 }}
              animate={{ width: `${((currentStepIndex + 1) / QUESTIONS.length) * 100}%` }}
              transition={{ ease: "easeInOut", duration: 0.5 }}
            />
          </div>
        )}

        {/* Main Content Area */}
        <main className="w-full flex-1 flex flex-col justify-center py-10">
          <AnimatePresence mode="wait" custom={direction}>
            {!isContextComplete ? (
              <motion.div
                key={currentStepIndex}
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                className="w-full"
              >
                <div className="space-y-4">
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2"
                  >
                    <span className="text-[10px] font-mono tracking-[0.2em] text-gray-400 uppercase">
                      {QUESTIONS[currentStepIndex].sectionLabel} • 0{currentStepIndex + 1}
                    </span>
                    <div className="h-[1px] flex-1 bg-gray-100" />
                  </motion.div>
                  
                  <div className="flex flex-col gap-10">
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-gray-50/80 backdrop-blur-sm self-start rounded-2xl p-6 border border-gray-100 shadow-sm relative"
                    >
                      <div className="absolute -left-2 top-6 w-4 h-4 bg-gray-50 border-l border-b border-gray-100 transform rotate-45" />
                      <h2 className="text-2xl sm:text-3xl font-medium tracking-tight leading-snug">
                        {QUESTIONS[currentStepIndex].question}
                      </h2>
                    </motion.div>

                    <motion.div 
                      variants={staggerContainer}
                      initial="hidden"
                      animate="show"
                      className="w-full"
                    >
                      {QUESTIONS[currentStepIndex].inputType === 'options' || QUESTIONS[currentStepIndex].inputType === 'boolean' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {(QUESTIONS[currentStepIndex].options || []).map(opt => (
                            <motion.button
                              key={opt}
                              variants={itemFadeUp}
                              onClick={() => handleNext(opt)}
                              whileHover={{ scale: 1.01 }}
                              whileTap={{ scale: 0.99 }}
                              className="group flex items-center justify-between p-4 border border-gray-100 bg-white rounded-xl shadow-sm hover:bg-black hover:text-white hover:border-black transition-all text-left duration-200"
                            >
                              <span className="font-medium text-sm">{opt}</span>
                              <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transform translate-x-[-10px] group-hover:translate-x-0 transition-all" />
                            </motion.button>
                          ))}
                        </div>
                      ) : (
                        <motion.div variants={itemFadeUp} className="group relative">
                          <div className="relative flex items-center bg-gray-50/50 border border-gray-100 rounded-2xl p-1 transition-all duration-300 focus-within:bg-white focus-within:border-black focus-within:ring-4 focus-within:ring-black/5 focus-within:shadow-[0_0_20px_rgba(0,0,0,0.05)]">
                            <input 
                              autoFocus
                              type={QUESTIONS[currentStepIndex].inputType === 'number' ? 'number' : 'text'}
                              value={userInput}
                              onChange={(e) => {
                                setUserInput(e.target.value);
                                if (error) setError(null);
                              }}
                              onKeyDown={(e) => e.key === 'Enter' && handleNext()}
                              placeholder="Type your response..."
                              className="flex-1 text-lg py-4 px-5 bg-transparent border-none focus:outline-none placeholder:text-gray-300 transition-all"
                            />
                            <motion.button 
                              onClick={() => handleNext()}
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="mr-2 p-3 bg-black text-white rounded-xl hover:bg-gray-800 transition-colors shadow-lg shadow-black/10"
                            >
                              <Send className="w-5 h-5" />
                            </motion.button>
                          </div>
                        </motion.div>
                      )}
                    </motion.div>

                    <AnimatePresence>
                      {error && (
                        <motion.p 
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="mt-4 text-xs font-medium text-red-500 flex items-center gap-2"
                        >
                          <AlertCircle className="w-3 h-3" />
                          {error}
                        </motion.p>
                      )}
                    </AnimatePresence>

                    <div className="mt-10 flex items-center justify-between">
                      <button 
                        onClick={handleBack}
                        disabled={currentStepIndex === 0}
                        className="text-xs font-medium text-gray-400 hover:text-black disabled:opacity-0 transition-all flex items-center gap-2"
                      >
                        <ChevronRight className="w-4 h-4 rotate-180" />
                        Back
                      </button>
                      
                      <AnimatePresence>
                        {lastConfirmation && (
                          <motion.div 
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-green-600"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {lastConfirmation}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="result"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full space-y-12 pb-20"
              >
                <header className="text-center space-y-2 px-4">
                  <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight">Evaluation Complete</h2>
                  <p className="text-gray-500 text-sm sm:text-lg">Technology assessment based on company context</p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 px-4">
                  {/* Company Profile Card */}
                  <div className="p-6 sm:p-8 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] space-y-4">
                    <div className="flex items-center gap-3 text-blue-600">
                      <Layers className="w-5 h-5" />
                      <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest">Profile</h4>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-gray-400 block mb-0.5">Role</span>
                        <p className="text-sm sm:text-base font-medium text-gray-900">{context.customer_context.role}</p>
                      </div>
                      <div>
                        <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-gray-400 block mb-0.5">Industry</span>
                        <p className="text-sm sm:text-base font-medium text-gray-900">{context.customer_context.industry}</p>
                      </div>
                    </div>
                  </div>

                  {/* Strategy Card */}
                  <div className="p-6 sm:p-8 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] space-y-4">
                    <div className="flex items-center gap-3 text-purple-600">
                      <BarChart3 className="w-5 h-5" />
                      <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest">Strategy</h4>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-gray-400 block mb-0.5">Horizon</span>
                        <p className="text-sm sm:text-base font-medium text-gray-900">{context.customer_context.time_horizon}</p>
                      </div>
                      <div>
                        <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-gray-400 block mb-0.5">Priority</span>
                        <p className="text-sm sm:text-base font-medium text-gray-900">{context.customer_context.strategic_priority}</p>
                      </div>
                      <div>
                        <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-gray-400 block mb-0.5">Risk Appetite</span>
                        <p className="text-sm sm:text-base font-medium text-gray-900">{context.customer_context.risk_appetite}</p>
                      </div>
                    </div>
                  </div>

                  {/* Readiness Card */}
                  <div className="p-6 sm:p-8 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] space-y-4">
                    <div className="flex items-center gap-3 text-green-600">
                      <Activity className="w-5 h-5" />
                      <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest">Readiness</h4>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-gray-400 block mb-0.5">Capabilities</span>
                        <p className="text-sm sm:text-base font-medium text-gray-900">{context.adoption_readiness_arl.internal_capabilities_score}/5</p>
                      </div>
                      <div>
                        <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-gray-400 block mb-0.5">Dedicated Team</span>
                        <p className="text-sm sm:text-base font-medium text-gray-900">{context.adoption_readiness_arl.dedicated_team_exists ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-gray-400 block mb-0.5">Budget</span>
                        <p className="text-sm sm:text-base font-medium text-gray-900">{context.adoption_readiness_arl.budget_available ? 'Yes' : 'No'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Evaluation Section */}
                <section className="space-y-8">
                  {!evaluationResponse ? (
                        <div className="max-w-xl mx-auto space-y-6 pt-10 px-4">
                          <div className="text-center space-y-2">
                            <h3 className="text-xl sm:text-2xl font-medium tracking-tight">Technology selection</h3>
                            <p className="text-gray-500 text-sm sm:text-base">
                              Enter a technology
                            </p>
                          </div>
                          <AnimatePresence>
                            {evaluationError && (
                              <motion.div
                                initial={{ opacity: 0, y: -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                role="alert"
                                className="flex gap-3 rounded-2xl border border-red-100 bg-red-50/90 p-4 text-left text-sm text-red-800"
                              >
                                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                                <div className="space-y-1">
                                  <p className="font-semibold">Could not complete analysis</p>
                                  <p className="text-red-700/90">{evaluationError}</p>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                          <div className="relative group">
                             <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center bg-white border border-gray-100 rounded-2xl sm:rounded-3xl p-1 shadow-sm transition-all duration-300 focus-within:ring-8 focus-within:ring-black/5 focus-within:border-black">
                                <input 
                                  autoFocus
                                  type="text"
                                  value={techToEvaluate}
                                  onChange={(e) => setTechToEvaluate(e.target.value)}
                                  onKeyDown={(e) => e.key === 'Enter' && !isEvaluating && runEvaluation()}
                                  placeholder="e.g. Distributed Ledger Technology"
                                  disabled={isEvaluating}
                                  className="flex-1 text-base sm:text-xl py-4 sm:py-6 px-6 sm:px-8 bg-transparent border-none focus:outline-none placeholder:text-gray-300 disabled:opacity-60"
                                />
                                <motion.button 
                                   type="button"
                                   onClick={() => void runEvaluation()} 
                                   disabled={isEvaluating || !techToEvaluate.trim()}
                                   whileHover={{ scale: 1.05 }}
                                   whileTap={{ scale: 0.95 }}
                                   className="m-1 sm:mr-3 p-4 bg-black text-white rounded-xl sm:rounded-2xl hover:bg-gray-800 disabled:bg-gray-100 disabled:text-gray-400 transition-all shadow-lg flex items-center justify-center min-w-[52px]"
                                 >
                                   {isEvaluating ? <RefreshCcw className="w-5 sm:w-6 h-5 sm:h-6 animate-spin" /> : <ArrowRight className="w-6 sm:w-7 h-6 sm:h-7" />}
                                 </motion.button>
                              </div>
                          </div>
                          <AnimatePresence>
                            {isEvaluating && (
                              <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="text-center text-sm font-medium text-gray-500"
                              >
                                Analyzing strategy…
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>
                  ) : (
                    <StrategyResultsDashboard
                      technology={techToEvaluate.trim()}
                      result={evaluationResponse.result}
                      onEvaluateAnother={() => {
                        setEvaluationResponse(null);
                        setEvaluationError(null);
                      }}
                      onPrint={() => window.print()}
                      onResetProfiling={reset}
                    />
                  )}
                </section>

                <div className="pt-12 text-center">
                  <details className="group inline-block">
                    <summary className="list-none text-[10px] text-gray-300 uppercase tracking-widest cursor-pointer hover:text-gray-500 transition-colors">
                      Raw Context Data
                    </summary>
                    <pre className="mt-4 p-6 bg-black text-green-400 text-left rounded-2xl text-xs overflow-auto max-h-40 font-mono shadow-2xl">
                      {JSON.stringify(context, null, 2)}
                    </pre>
                  </details>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

      </div>
    </div>
  );
}
