import { useMemo, useRef } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
  TrendingUp,
  Award,
  Clock,
  Repeat,
  FileDown,
  Trash2,
  ArrowLeft,
  Calendar,
  Trophy,
  Target,
  BarChart3,
} from 'lucide-react';
import type { SessionRecord, Page } from '../types';
import { clearSessions } from '../exerciseData';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ResultsProps {
  sessions: SessionRecord[];
  latestSession: SessionRecord | null;
  onNavigate: (page: Page) => void;
  onClearHistory: () => void;
}

export default function Results({
  sessions,
  latestSession,
  onNavigate,
  onClearHistory,
}: ResultsProps) {
  const reportRef = useRef<HTMLDivElement>(null);

  // Chart data for the latest session's score-over-time graph
  const chartData = useMemo(() => {
    if (!latestSession || latestSession.scoreHistory.length === 0) return null;
    return {
      labels: latestSession.scoreHistory.map((s) => `${s.time}s`),
      datasets: [
        {
          label: 'Technique Score',
          data: latestSession.scoreHistory.map((s) => s.score),
          borderColor: '#0ea5e9',
          backgroundColor: 'rgba(14, 165, 233, 0.1)',
          fill: true,
          tension: 0.35,
          pointRadius: 2,
          pointHoverRadius: 5,
          borderWidth: 2,
        },
      ],
    };
  }, [latestSession]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1e293b',
        titleColor: '#fff',
        bodyColor: '#cbd5e1',
        padding: 12,
        borderRadius: 8,
      },
    },
    scales: {
      y: {
        min: 0,
        max: 100,
        grid: { color: 'rgba(148, 163, 184, 0.15)' },
        ticks: { color: '#64748b', font: { size: 11 } },
      },
      x: {
        grid: { display: false },
        ticks: { color: '#64748b', font: { size: 10 }, maxTicksLimit: 10 },
      },
    },
  };

  // ===== Export PDF report using jsPDF =====
  const exportPDF = () => {
    // jsPDF is loaded from npm
    import('jspdf').then(({ jsPDF }) => {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();

      // Header
      doc.setFillColor(14, 165, 233);
      doc.rect(0, 0, pageWidth, 30, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.text('Pose Estimation Fitness Analytics', 14, 15);
      doc.setFontSize(10);
      doc.text('KL University · Final Year Project Report', 14, 23);

      // Latest session summary
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(13);
      doc.text('Session Report', 14, 45);

      if (latestSession) {
        doc.setFontSize(11);
        doc.setTextColor(100, 116, 139);
        const lines = [
          `Exercise: ${latestSession.exerciseLabel}`,
          `Age Group: ${latestSession.ageGroupLabel} (${latestSession.ageGroup})`,
          `Date: ${new Date(latestSession.date).toLocaleString()}`,
          `Duration: ${latestSession.durationSec} seconds`,
          `Total Reps: ${latestSession.reps}`,
          `Average Score: ${latestSession.avgScore} / 100`,
          `Max Score: ${latestSession.maxScore} / 100`,
        ];
        lines.forEach((line, i) => {
          doc.text(line, 14, 58 + i * 7);
        });

        // Score history table
        doc.setFontSize(11);
        doc.setTextColor(30, 41, 59);
        doc.text('Score History Samples', 14, 115);
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text('Time (s)     Score', 14, 122);
        latestSession.scoreHistory.slice(0, 25).forEach((s, i) => {
          doc.text(`${s.time}s           ${s.score}`, 14, 129 + i * 5);
        });
      } else {
        doc.setFontSize(11);
        doc.setTextColor(100, 116, 139);
        doc.text('No session data available.', 14, 58);
      }

      // All sessions summary
      const yStart = latestSession
        ? 129 + Math.min(25, latestSession.scoreHistory.length) * 5 + 10
        : 65;
      doc.setFontSize(12);
      doc.setTextColor(30, 41, 59);
      doc.text('All Sessions', 14, yStart);
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(
        'Date              Exercise        Reps   Avg Score   Max Score',
        14,
        yStart + 7
      );
      sessions.slice(-15).forEach((s, i) => {
        const date = new Date(s.date).toLocaleDateString();
        doc.text(
          `${date}   ${s.exerciseLabel.padEnd(14)} ${String(s.reps).padStart(4)}   ${String(s.avgScore).padStart(9)}   ${String(s.maxScore).padStart(9)}`,
          14,
          yStart + 14 + i * 5
        );
      });

      doc.save('fitness-report.pdf');
    });
  };

  // Stats for the latest session
  const stats = latestSession
    ? [
        { icon: Repeat, label: 'Reps', value: `${latestSession.reps}`, color: 'text-brand-600' },
        { icon: Award, label: 'Avg Score', value: `${latestSession.avgScore}`, color: 'text-accent-600' },
        { icon: Trophy, label: 'Max Score', value: `${latestSession.maxScore}`, color: 'text-amber-500' },
        { icon: Clock, label: 'Duration', value: `${latestSession.durationSec}s`, color: 'text-slate-600' },
      ]
    : null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-50 to-brand-50/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate('home')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Home
            </button>
            <h2 className="text-xl font-bold font-heading text-slate-800">
              Results & Analytics
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportPDF}
              disabled={!latestSession}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gradient-to-r from-brand-600 to-accent-600 text-white text-sm font-medium hover:shadow-md transition-shadow disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileDown className="w-4 h-4" />
              Export PDF
            </button>
            {sessions.length > 0 && (
              <button
                onClick={onClearHistory}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 transition-colors text-sm"
              >
                <Trash2 className="w-4 h-4" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Empty state */}
        {sessions.length === 0 && (
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-12 text-center">
            <BarChart3 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-700 mb-2">
              No Sessions Yet
            </h3>
            <p className="text-slate-500 mb-6">
              Complete a workout to see your scores, rep history, and analytics here.
            </p>
            <button
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 text-white font-semibold shadow-lg hover:scale-105 transition-transform"
            >
              <TrendingUp className="w-5 h-5" />
              Start a Workout
            </button>
          </div>
        )}

        {/* Latest session stats */}
        {latestSession && stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 animate-fade-in">
            {stats.map((s) => (
              <div
                key={s.label}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm"
              >
                <s.icon className={`w-5 h-5 ${s.color} mb-2`} />
                <div className="text-3xl font-bold text-slate-800">{s.value}</div>
                <div className="text-xs text-slate-400 uppercase tracking-wide">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Score graph */}
        {latestSession && chartData && (
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 mb-6 animate-fade-in">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-brand-600" />
              <h3 className="font-semibold text-slate-800">
                Technique Score Over Time
              </h3>
              <span className="ml-auto text-sm text-slate-400">
                {latestSession.exerciseLabel} · {latestSession.ageGroupLabel}
              </span>
            </div>
            <div className="h-64">
              <Line data={chartData} options={chartOptions} />
            </div>
          </div>
        )}

        {/* Performance history table */}
        {sessions.length > 0 && (
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden animate-fade-in">
            <div className="flex items-center gap-2 p-6 pb-4">
              <Target className="w-5 h-5 text-accent-600" />
              <h3 className="font-semibold text-slate-800">Performance History</h3>
              <span className="ml-auto text-sm text-slate-400">
                {sessions.length} session{sessions.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50/50">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" /> Date
                      </div>
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Exercise
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Age Group
                    </th>
                    <th className="text-center px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Reps
                    </th>
                    <th className="text-center px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Avg Score
                    </th>
                    <th className="text-center px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Max Score
                    </th>
                    <th className="text-center px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Duration
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...sessions].reverse().map((s) => (
                    <tr
                      key={s.id}
                      className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="px-6 py-3 text-sm text-slate-600">
                        {new Date(s.date).toLocaleDateString()}{' '}
                        <span className="text-slate-400">
                          {new Date(s.date).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-sm font-medium text-slate-700">
                        {s.exerciseLabel}
                      </td>
                      <td className="px-6 py-3 text-sm text-slate-500">
                        {s.ageGroupLabel}
                      </td>
                      <td className="px-6 py-3 text-sm text-center text-slate-700 font-medium">
                        {s.reps}
                      </td>
                      <td className="px-6 py-3 text-sm text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                            s.avgScore >= 75
                              ? 'bg-accent-100 text-accent-700'
                              : s.avgScore >= 50
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {s.avgScore}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-sm text-center text-slate-700 font-medium">
                        {s.maxScore}
                      </td>
                      <td className="px-6 py-3 text-sm text-center text-slate-500">
                        {s.durationSec}s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
