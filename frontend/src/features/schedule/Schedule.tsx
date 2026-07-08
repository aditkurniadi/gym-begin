import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { Calendar, Play, Check, PlusCircle, List, X } from 'lucide-react';

interface PlannedExercise {
  id: string;
  exercise_id: string;
  slug: string;
  name: string;
  order_index: number;
  target_sets: number;
  target_reps: number;
  rest_seconds: number;
}

interface PlannedSession {
  id: string;
  weekly_plan_id: string;
  scheduled_date: string;
  name: string;
  status: string;
  exercises: PlannedExercise[];
}

interface WeeklyPlan {
  id: string;
  user_id: string;
  template_id: string;
  week_start_date: string;
  status: string;
  sessions: PlannedSession[];
}

interface LoggedSet {
  id: string;
  workout_session_id: string;
  exercise_id: string;
  set_number: number;
  reps: number;
  weight_kg: string;
  rpe?: number;
  completed_at: string;
}

interface ScheduleEntry {
  day_of_week: number;
  routine_id: string;
  routine_name: string;
}

interface Routine {
  id: string;
  name: string;
  description: string;
  exercise_count: number;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const Schedule: React.FC = () => {
  const [plan, setPlan] = useState<WeeklyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  // Active workout states
  const [activeSession, setActiveSession] = useState<PlannedSession | null>(null);
  const [workoutSessionId, setWorkoutSessionId] = useState<string | null>(null);
  const [loggedSets, setLoggedSets] = useState<LoggedSet[]>([]);
  const [inputs, setInputs] = useState<{ [exerciseId: string]: { reps: number; weight: number; rpe: number } }>({});

  // Custom schedule tab
  const [tab, setTab] = useState<'plan' | 'custom'>('plan');
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const fetchCurrentPlan = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/plans/current');
      setPlan(response.data);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setPlan(null);
      } else {
        setError('Failed to fetch your weekly schedule.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentPlan();
  }, [fetchCurrentPlan]);

  const fetchSchedule = useCallback(async () => {
    setLoadingSchedule(true);
    try {
      const [schedRes, routinesRes] = await Promise.all([
        api.get('/schedule'),
        api.get('/routines'),
      ]);
      setSchedule(schedRes.data.data || []);
      setRoutines(routinesRes.data.data || []);
    } catch {
      setSchedule([]);
      setRoutines([]);
    } finally {
      setLoadingSchedule(false);
    }
  }, []);

  const handleGeneratePlan = async () => {
    setGenerating(true);
    setError(null);
    try {
      const response = await api.post('/plans/generate', {});
      setPlan(response.data);
    } catch (err: any) {
      const msg = err.response?.data?.error?.message;
      if (err.response?.status === 400 && msg?.includes('profile must include experience level and training days')) {
        setError('PROFILE_MISSING');
      } else {
        setError(msg || 'Failed to generate weekly plan.');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleStartWorkout = async (session: PlannedSession) => {
    setError(null);
    try {
      const response = await api.post(`/sessions/${session.id}/start-workout`, {});
      setWorkoutSessionId(response.data.id);
      setActiveSession(session);
      setLoggedSets([]);
      const newInputs: typeof inputs = {};
      session.exercises.forEach((ex) => {
        newInputs[ex.exercise_id] = { reps: ex.target_reps, weight: 20, rpe: 8 };
      });
      setInputs(newInputs);
    } catch {
      setError('Failed to start workout session.');
    }
  };

  const handleLogSet = async (exerciseId: string) => {
    if (!workoutSessionId) return;
    const input = inputs[exerciseId];
    const setNumber = loggedSets.filter((s) => s.exercise_id === exerciseId).length + 1;
    try {
      const response = await api.post(`/workouts/${workoutSessionId}/set-logs`, {
        exercise_id: exerciseId,
        set_number: setNumber,
        reps: input.reps,
        weight_kg: input.weight,
        rpe: input.rpe,
      });
      setLoggedSets((prev) => [...prev, response.data]);
    } catch {
      setError('Failed to log set.');
    }
  };

  const handleCompleteWorkout = async () => {
    if (!workoutSessionId) return;
    try {
      await api.post(`/workouts/${workoutSessionId}/complete`, {});
      await fetchCurrentPlan();
      setWorkoutSessionId(null);
      setActiveSession(null);
      setLoggedSets([]);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to complete workout.');
    }
  };

  const assignRoutine = (dayOfWeek: number, routineId: string) => {
    const routine = routines.find((r) => r.id === routineId);
    setSchedule((prev) => {
      const filtered = prev.filter((s) => s.day_of_week !== dayOfWeek);
      if (!routineId) return filtered;
      return [...filtered, { day_of_week: dayOfWeek, routine_id: routineId, routine_name: routine?.name || '' }];
    });
    setSelectedDay(null);
  };

  const handleSaveSchedule = async () => {
    setSavingSchedule(true);
    try {
      const res = await api.put('/schedule', {
        schedules: schedule.map((s) => ({ day_of_week: s.day_of_week, routine_id: s.routine_id })),
      });
      setSchedule(res.data.data || []);
    } catch {
      setError('Failed to save schedule.');
    } finally {
      setSavingSchedule(false);
    }
  };

  const removeScheduleDay = async (dayOfWeek: number) => {
    try {
      await api.delete(`/schedule/${dayOfWeek}`);
      setSchedule((prev) => prev.filter((s) => s.day_of_week !== dayOfWeek));
    } catch {
      setError('Failed to clear day.');
    }
  };

  if (loading && tab === 'plan') {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-6 w-1/4 rounded bg-bg-3"></div>
        <div className="h-40 rounded-ui-lg bg-bg-1"></div>
      </div>
    );
  }

  if (activeSession && workoutSessionId) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line-0 pb-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-0 font-semibold">
              Workout Session In Progress
            </span>
            <h1 className="font-display text-2xl font-bold text-text-0">{activeSession.name}</h1>
          </div>
          <button
            onClick={handleCompleteWorkout}
            className="flex h-11 items-center gap-2 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-6 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120"
          >
            <Check className="h-5 w-5" />
            Complete Workout
          </button>
        </div>

        {error && (
          <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">
            {error}
          </div>
        )}

        <div className="space-y-6">
          {activeSession.exercises.map((ex) => {
            const currentSets = loggedSets.filter((s) => s.exercise_id === ex.exercise_id);
            const input = inputs[ex.exercise_id] || { reps: 10, weight: 20, rpe: 8 };
            return (
              <section key={ex.id} className="rounded-ui-lg border border-line-0 bg-bg-1 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-line-0 pb-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-text-0">{ex.name}</h3>
                    <p className="text-xs text-text-2">
                      Target: {ex.target_sets} Sets x {ex.target_reps} Reps • {ex.rest_seconds}s Rest
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-accent-1">
                    Logged: {currentSets.length} / {ex.target_sets}
                  </span>
                </div>
                {currentSets.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-line-0 text-text-2 text-xs font-mono uppercase tracking-wider">
                          <th className="py-2">Set</th>
                          <th className="py-2">Reps</th>
                          <th className="py-2">Weight</th>
                          <th className="py-2">RPE</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentSets.map((set) => (
                          <tr key={set.id} className="border-b border-line-0 text-sm font-mono font-semibold">
                            <td className="py-2">{set.set_number}</td>
                            <td className="py-2">{set.reps}</td>
                            <td className="py-2">{set.weight_kg} kg</td>
                            <td className="py-2">{set.rpe || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className="grid gap-3 grid-cols-3 sm:grid-cols-4 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-text-2 mb-1">Reps</label>
                    <input type="number" value={input.reps}
                      onChange={(e) => setInputs((prev) => ({ ...prev, [ex.exercise_id]: { ...input, reps: parseInt(e.target.value) || 0 } }))}
                      className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 text-center font-mono font-semibold" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-2 mb-1">Weight (kg)</label>
                    <input type="number" value={input.weight}
                      onChange={(e) => setInputs((prev) => ({ ...prev, [ex.exercise_id]: { ...input, weight: parseFloat(e.target.value) || 0 } }))}
                      className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 text-center font-mono font-semibold" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-2 mb-1">RPE</label>
                    <input type="number" min="1" max="10" value={input.rpe}
                      onChange={(e) => setInputs((prev) => ({ ...prev, [ex.exercise_id]: { ...input, rpe: parseInt(e.target.value) || 8 } }))}
                      className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 text-center font-mono font-semibold" />
                  </div>
                  <button onClick={() => handleLogSet(ex.exercise_id)}
                    className="col-span-3 sm:col-span-1 h-10 rounded-ui-sm border border-line-0 bg-bg-2 hover:bg-bg-3 font-semibold text-text-0 transition-all duration-120 flex items-center justify-center gap-1.5">
                    <PlusCircle className="h-4 w-4 text-accent-0" />
                    Log Set
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  const tabBar = (
    <div className="flex gap-1 rounded-ui-lg border border-line-0 bg-bg-1 p-1 w-fit">
      <button onClick={() => setTab('plan')}
        className={`rounded-ui-sm px-4 py-2 text-sm font-semibold transition-all duration-120 ${tab === 'plan' ? 'bg-accent-0 text-bg-0' : 'text-text-2 hover:text-text-0'}`}>
        Auto Plan
      </button>
      <button onClick={() => { setTab('custom'); fetchSchedule(); }}
        className={`rounded-ui-sm px-4 py-2 text-sm font-semibold transition-all duration-120 ${tab === 'custom' ? 'bg-accent-0 text-bg-0' : 'text-text-2 hover:text-text-0'}`}>
        Custom Schedule
      </button>
    </div>
  );

  if (tab === 'custom') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">Workout Schedule</h1>
            <p className="mt-1 text-sm text-text-2">Assign custom routines to each day of the week.</p>
          </div>
          {tabBar}
        </div>

        {error && (
          <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">
            {error}
          </div>
        )}

        {loadingSchedule ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="animate-pulse h-16 rounded-ui-lg bg-bg-1"></div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {DAY_NAMES.map((dayName, idx) => {
              const entry = schedule.find((s) => s.day_of_week === idx);
              return (
                <div key={idx} className="rounded-ui-lg border border-line-0 bg-bg-1 p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono text-xs font-semibold text-accent-1 uppercase w-20 shrink-0">{dayName}</span>
                    {entry ? (
                      <div className="min-w-0">
                        <span className="font-display font-bold text-text-0 text-sm">{entry.routine_name}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-text-2">Rest day</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {selectedDay === idx ? (
                      <div className="flex items-center gap-2">
                        <select
                          value=""
                          onChange={(e) => assignRoutine(idx, e.target.value)}
                          className="h-9 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-xs text-text-0 focus:outline-none focus:border-accent-0"
                        >
                          <option value="">Select routine...</option>
                          {routines.map((r) => (
                            <option key={r.id} value={r.id}>{r.name}</option>
                          ))}
                        </select>
                        <button onClick={() => setSelectedDay(null)}
                          className="p-1.5 rounded-ui-sm text-text-2 hover:text-text-0 hover:bg-bg-2 transition-all duration-120">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button onClick={() => setSelectedDay(idx)}
                          className="h-8 rounded-ui-sm border border-line-1 bg-bg-2 hover:bg-bg-3 text-xs font-semibold text-text-0 px-3 transition-all duration-120">
                          {entry ? 'Change' : 'Assign'}
                        </button>
                        {entry && (
                          <button onClick={() => removeScheduleDay(idx)}
                            className="p-1.5 rounded-ui-sm text-text-2 hover:text-semantic-danger hover:bg-bg-2 transition-all duration-120">
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-end">
          <button
            onClick={handleSaveSchedule}
            disabled={savingSchedule}
            className="h-11 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-6 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120 disabled:opacity-50"
          >
            {savingSchedule ? 'Saving...' : 'Save Schedule'}
          </button>
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">Workout Schedule</h1>
            <p className="mt-1 text-sm text-text-2">Generate and manage your weekly workout schedules tailored to your profile goals.</p>
          </div>
          {tabBar}
        </div>

        {error === 'PROFILE_MISSING' ? (
          <div className="rounded-ui-sm border border-semantic-warning/30 bg-semantic-warning/10 p-4 text-sm text-semantic-warning">
            <p className="mb-2">Your profile is incomplete. We need your experience level and training days to generate a plan.</p>
            <Link to="/profile" className="font-bold underline">Go to Profile Settings</Link>
          </div>
        ) : error ? (
          <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">{error}</div>
        ) : null}

        <div className="rounded-ui-lg border border-line-0 bg-bg-1 p-12 text-center space-y-4">
          <Calendar className="h-12 w-12 text-text-2 mx-auto" />
          <h2 className="font-display text-lg font-bold text-text-0">No Active Weekly Plan</h2>
          <p className="text-sm text-text-2 max-w-sm mx-auto">
            You don't have an active training plan for this week. Press the button below to generate a new schedule based on your profile preferences.
          </p>
          <button onClick={handleGeneratePlan} disabled={generating}
            className="h-11 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-6 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120 disabled:opacity-50">
            {generating ? 'Generating Plan...' : 'Generate New Plan'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">Workout Schedule</h1>
          <p className="mt-1 text-sm text-text-2">Weekly Split • Start Date: <span className="font-mono">{plan.week_start_date}</span></p>
        </div>
        <div className="flex items-center gap-3">
          {tabBar}
          <button onClick={handleGeneratePlan} disabled={generating}
            className="h-10 rounded-ui-sm border border-line-1 bg-bg-1 hover:bg-bg-2 font-semibold text-text-0 px-4 transition-all duration-120">
            Regenerate Split
          </button>
        </div>
      </div>

      {error === 'PROFILE_MISSING' ? (
        <div className="rounded-ui-sm border border-semantic-warning/30 bg-semantic-warning/10 p-4 text-sm text-semantic-warning">
          <p className="mb-2">Your profile is incomplete.</p>
          <Link to="/profile" className="font-bold underline">Go to Profile Settings</Link>
        </div>
      ) : error ? (
        <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">{error}</div>
      ) : null}

      <div className="space-y-4">
        {plan.sessions.map((session) => (
          <article key={session.id}
            className="rounded-ui-lg border border-line-0 bg-bg-1 p-6 flex flex-col justify-between md:flex-row md:items-center gap-6 shadow-ui-card">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold text-accent-1">{session.scheduled_date}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${session.status === 'completed' ? 'border-semantic-success/30 bg-semantic-success/10 text-semantic-success' : 'border-line-1 bg-bg-2 text-text-2'}`}>
                  {session.status}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-text-0">{session.name}</h3>
              <p className="text-sm text-text-1">
                {session.exercises.length === 0 ? 'Active rest day.' : session.exercises.map((e) => e.name).join(', ')}
              </p>
            </div>
            {session.exercises.length > 0 && session.status !== 'completed' && (
              <button onClick={() => handleStartWorkout(session)}
                className="flex items-center justify-center gap-2 h-11 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-5 hover:opacity-90 active:scale-95 transition-all duration-120 shadow-ui-button self-start md:self-auto">
                <Play className="h-4 w-4 fill-bg-0" />
                Start Workout
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};

export default Schedule;
