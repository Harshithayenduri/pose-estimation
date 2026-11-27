import { useState, useEffect } from 'react';
import Header from './components/Header';
import Home from './components/Home';
import LiveAnalysis from './components/LiveAnalysis';
import Results from './components/Results';
import type { AgeGroup, ExerciseType, Page, SessionRecord, ScoreSample } from './types';
import { initExerciseDB, getSessions, saveSession, clearSessions } from './exerciseData';

function App() {
  const [page, setPage] = useState<Page>('home');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('young');
  const [exercise, setExercise] = useState<ExerciseType>('squats');
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [latestSession, setLatestSession] = useState<SessionRecord | null>(null);

  // Initialize exercise database in localStorage on first load
  useEffect(() => {
    initExerciseDB();
    setSessions(getSessions());
  }, []);

  // Handle start workout from Home page
  const handleStart = (age: AgeGroup, ex: ExerciseType) => {
    setAgeGroup(age);
    setExercise(ex);
    setPage('live');
  };

  // Handle session end from Live Analysis page — save to localStorage
  const handleSessionEnd = (data: {
    reps: number;
    avgScore: number;
    maxScore: number;
    durationSec: number;
    scoreHistory: ScoreSample[];
  }) => {
    const record: SessionRecord = {
      id: `session-${Date.now()}`,
      exercise,
      exerciseLabel: getExerciseLabel(exercise),
      ageGroup,
      ageGroupLabel: getAgeLabel(ageGroup),
      reps: data.reps,
      avgScore: data.avgScore,
      maxScore: data.maxScore,
      durationSec: data.durationSec,
      date: new Date().toISOString(),
      scoreHistory: data.scoreHistory,
    };
    saveSession(record);
    setSessions(getSessions());
    setLatestSession(record);
    setPage('results');
  };

  // Clear all session history
  const handleClearHistory = () => {
    clearSessions();
    setSessions([]);
    setLatestSession(null);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      {page === 'home' && (
        <Home
          onStart={handleStart}
          onNavigate={setPage}
          sessionCount={sessions.length}
        />
      )}
      {page === 'live' && (
        <LiveAnalysis
          ageGroup={ageGroup}
          exercise={exercise}
          onSessionEnd={handleSessionEnd}
          onExit={() => setPage('home')}
        />
      )}
      {page === 'results' && (
        <Results
          sessions={sessions}
          latestSession={latestSession}
          onNavigate={setPage}
          onClearHistory={handleClearHistory}
        />
      )}
    </div>
  );
}

// Helper to get exercise label
function getExerciseLabel(ex: ExerciseType): string {
  const labels: Record<ExerciseType, string> = {
    squats: 'Squats',
    pushups: 'Push-ups',
    situps: 'Sit-ups',
    jumpingjacks: 'Jumping Jacks',
  };
  return labels[ex];
}

// Helper to get age group label
function getAgeLabel(ag: AgeGroup): string {
  const labels: Record<AgeGroup, string> = {
    child: 'Child',
    young: 'Young Adult',
    adult: 'Adult',
    senior: 'Senior',
  };
  return labels[ag];
}

export default App;
