import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import { CalendarDays, CheckCircle2, Clock } from 'lucide-react';

interface WorkoutHistoryResponse {
  id: string;
  planned_session_id?: string;
  planned_session_name?: string;
  started_at: string;
  completed_at?: string;
  status: string;
}

const History: React.FC = () => {
  const [history, setHistory] = useState<WorkoutHistoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await api.get('/workouts/history');
        setHistory(response.data.data || []);
      } catch (err: any) {
        setError('Failed to load workout history.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-6 w-1/4 rounded bg-bg-3"></div>
        <div className="space-y-4">
          <div className="h-24 rounded-ui-lg bg-bg-1"></div>
          <div className="h-24 rounded-ui-lg bg-bg-1"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">
          History
        </h1>
        <p className="mt-1 text-sm text-text-2">
          Review your past workout sessions.
        </p>
      </div>

      {error && (
        <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">
          {error}
        </div>
      )}

      {!loading && !error && history.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-ui-lg border border-line-0 bg-bg-1 p-12 text-center shadow-ui-card">
          <CalendarDays className="h-12 w-12 text-text-2 mb-4" />
          <h3 className="font-display text-lg font-bold text-text-0">No history yet</h3>
          <p className="mt-1 max-w-sm text-sm text-text-2">
            You haven't completed any workouts yet. Once you finish a session, it will appear here.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {history.map((session) => (
          <div
            key={session.id}
            className="rounded-ui-lg border border-line-0 bg-bg-1 p-5 shadow-ui-card flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-text-0">
                {session.planned_session_name || 'Free Workout'}
              </h3>
              <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                session.status === 'completed'
                  ? 'bg-semantic-success/10 text-semantic-success'
                  : 'bg-bg-2 text-text-2'
              }`}>
                {session.status === 'completed' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : null}
                {session.status === 'completed' ? 'Completed' : session.status}
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-text-2">
              <div className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" />
                {new Date(session.started_at).toLocaleDateString(undefined, {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {new Date(session.started_at).toLocaleTimeString(undefined, {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default History;
