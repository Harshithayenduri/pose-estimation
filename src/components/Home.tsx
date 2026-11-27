import { useState } from 'react';
import {
  Footprints,
  Dumbbell,
  Activity,
  Zap,
  ArrowRight,
  ChevronRight,
  TrendingUp,
  Target,
  BarChart3,
  Camera,
  ShieldCheck,
} from 'lucide-react';
import type { AgeGroup, ExerciseType, Page } from '../types';
import { AGE_GROUPS, EXERCISES } from '../exerciseData';

// Icon map for exercises
const ICONS: Record<string, typeof Footprints> = {
  Footprints,
  Dumbbell,
  Activity,
  Zap,
};

interface HomeProps {
  onStart: (age: AgeGroup, exercise: ExerciseType) => void;
  onNavigate: (page: Page) => void;
  sessionCount: number;
}

export default function Home({ onStart, onNavigate, sessionCount }: HomeProps) {
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('young');
  const [exercise, setExercise] = useState<ExerciseType>('squats');

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 via-brand-50/30 to-accent-50/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* ===== Hero Section ===== */}
        <div className="text-center mb-12 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 border border-slate-200 shadow-sm mb-6">
            <span className="w-2 h-2 rounded-full bg-accent-500 animate-pulse" />
            <span className="text-sm font-medium text-slate-600">
              Real-Time AI Pose Detection · PCK 92% · 20+ FPS
            </span>
          </div>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold font-heading text-slate-800 mb-4 leading-tight">
            Train Smarter with{' '}
            <span className="gradient-text">AI Pose Analysis</span>
          </h2>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">
            Get instant feedback on your exercise technique using 33-point body
            landmark detection. Real-time scoring, rep counting, and joint angle
            monitoring — all in your browser.
          </p>
        </div>

        {/* ===== Feature Cards ===== */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          {[
            { icon: Camera, title: 'Live Webcam', desc: 'Real-time skeleton overlay on your video feed' },
            { icon: Target, title: 'Technique Score', desc: '0-100 score with instant corrective feedback' },
            { icon: BarChart3, title: 'Analytics', desc: 'Score graphs, rep history, and PDF reports' },
          ].map((f, i) => (
            <div
              key={f.title}
              className="glass-card rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow animate-fade-in"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center mb-3">
                <f.icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-semibold text-slate-800 mb-1">{f.title}</h3>
              <p className="text-sm text-slate-500">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* ===== Age Group Selector ===== */}
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 mb-6 animate-fade-in">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-brand-600" />
            <h3 className="font-semibold text-slate-800">Select Your Age Group</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {(Object.keys(AGE_GROUPS) as AgeGroup[]).map((key) => {
              const ag = AGE_GROUPS[key];
              const active = ageGroup === key;
              return (
                <button
                  key={key}
                  onClick={() => setAgeGroup(key)}
                  className={`text-left p-4 rounded-xl border-2 transition-all ${
                    active
                      ? 'border-brand-500 bg-brand-50 shadow-md'
                      : 'border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="font-bold text-slate-800">{ag.label}</span>
                    <span className="text-xs font-medium text-slate-400">{ag.range}</span>
                  </div>
                  <p className="text-xs text-slate-500">{ag.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* ===== Exercise Selector ===== */}
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 mb-8 animate-fade-in">
          <div className="flex items-center gap-2 mb-4">
            <Dumbbell className="w-5 h-5 text-accent-600" />
            <h3 className="font-semibold text-slate-800">Choose Your Exercise</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {(Object.keys(EXERCISES) as ExerciseType[]).map((key) => {
              const ex = EXERCISES[key];
              const Icon = ICONS[ex.icon] ?? Activity;
              const active = exercise === key;
              return (
                <button
                  key={key}
                  onClick={() => setExercise(key)}
                  className={`text-left p-4 rounded-xl border-2 transition-all group ${
                    active
                      ? 'border-accent-500 bg-accent-50 shadow-md'
                      : 'border-slate-200 bg-white hover:border-accent-300 hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 transition-colors ${
                      active
                        ? 'bg-gradient-to-br from-brand-500 to-accent-500'
                        : 'bg-slate-100 group-hover:bg-accent-100'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-600'}`}
                    />
                  </div>
                  <h4 className="font-semibold text-slate-800 text-sm">{ex.label}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{ex.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* ===== Start Button + Results Link ===== */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={() => onStart(ageGroup, exercise)}
            className="group flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-brand-600 to-accent-600 text-white font-semibold text-lg shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Zap className="w-5 h-5" />
            Start Workout
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          <button
            onClick={() => onNavigate('results')}
            className="flex items-center gap-2 px-6 py-4 rounded-2xl bg-white border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
          >
            <TrendingUp className="w-5 h-5 text-slate-500" />
            View Results
            {sessionCount > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full bg-accent-100 text-accent-700 text-xs font-bold">
                {sessionCount}
              </span>
            )}
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  );
}
