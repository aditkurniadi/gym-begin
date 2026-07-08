import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { Dumbbell, Flame, User as UserIcon } from 'lucide-react';

interface Profile {
  display_name?: string;
  training_days_per_week?: number;
  experience_level?: string;
  goal?: string;
  onboarding_completed: boolean;
}

interface PlannedSession {
  id: string;
  scheduled_date: string;
  name: string;
  status: string;
}

interface WeeklyPlan {
  sessions: PlannedSession[];
}

interface NutritionSummary {
  total_protein_g: number;
  total_calories: number;
}

interface TodayRoutineExercise {
  id: string;
  exercise_id: string;
  slug: string;
  name: string;
  sets: number;
  reps: number;
  rest_seconds: number;
  order: number;
}

interface TodayRoutine {
  day_of_week: number;
  routine_id: string;
  routine_name: string;
  exercises: TodayRoutineExercise[];
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [todaySession, setTodaySession] = useState<PlannedSession | null>(null);
  const [todayRoutine, setTodayRoutine] = useState<TodayRoutine | null>(null);
  const [nutrition, setNutrition] = useState<NutritionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const todayStr = new Date().toISOString().split('T')[0];

        const [profileRes, planRes, nutritionRes, todayRoutineRes] = await Promise.all([
          api.get('/profile'),
          api.get('/plans/current').catch(() => null),
          api.get(`/nutrition/summary?date=${todayStr}`).catch(() => null),
          api.get('/schedule/today').catch(() => null),
        ]);

        setProfile(profileRes.data);

        if (planRes?.data) {
          const planData: WeeklyPlan = planRes.data;
          const found = planData.sessions.find((s) => s.scheduled_date === todayStr);
          if (found) {
            setTodaySession(found);
          }
        }

        if (todayRoutineRes?.data?.data) {
          setTodayRoutine(todayRoutineRes.data.data);
        }

        if (nutritionRes?.data) {
          setNutrition(nutritionRes.data);
        }
      } catch (err: any) {
        setError('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse rounded-ui-lg border border-line-0 bg-bg-1 p-6 space-y-4">
          <div className="h-4 w-1/4 rounded bg-bg-3"></div>
          <div className="h-8 w-1/2 rounded bg-bg-3"></div>
          <div className="h-4 w-1/3 rounded bg-bg-3"></div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="animate-pulse rounded-ui-lg border border-line-0 bg-bg-1 p-6 space-y-4">
            <div className="h-6 w-1/3 rounded bg-bg-3"></div>
            <div className="h-4 w-2/3 rounded bg-bg-3"></div>
            <div className="h-10 w-full rounded-ui-sm bg-bg-3"></div>
          </div>
          <div className="animate-pulse rounded-ui-lg border border-line-0 bg-bg-1 p-6 space-y-4">
            <div className="h-6 w-1/3 rounded bg-bg-3"></div>
            <div className="h-4 w-2/3 rounded bg-bg-3"></div>
            <div className="h-12 w-12 rounded-full bg-bg-3 mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  const targetProtein = (profile as any)?.protein_target_g || 130;
  const pPercent = nutrition ? Math.min(Math.round((nutrition.total_protein_g / targetProtein) * 100), 100) : 0;

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">
          Good day, <span className="text-accent-0">{profile?.display_name || 'Athlete'}</span>
        </h1>
        <p className="mt-1 text-sm text-text-2">
          Here is your training status and progress for today.
        </p>
      </div>

      {error && (
        <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">
          {error}
        </div>
      )}

      {/* Profile Overview Card */}
      <article className="rounded-ui-lg border border-line-0 bg-bg-1 p-6 shadow-ui-card">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-bg-2 border border-line-1 text-accent-0">
            <UserIcon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-text-0">
              {profile?.display_name || 'No Name Set'}
            </h2>
            <div className="mt-1 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-bg-2 px-2.5 py-0.5 font-semibold text-text-1 border border-line-0">
                Target: {profile?.training_days_per_week || 0} Days/Week
              </span>
              {profile?.experience_level && (
                <span className="rounded-full bg-bg-2 px-2.5 py-0.5 font-semibold text-accent-1 border border-line-0 capitalize">
                  {profile.experience_level}
                </span>
              )}
              {profile?.goal && (
                <span className="rounded-full bg-bg-2 px-2.5 py-0.5 font-semibold text-accent-2 border border-line-0 capitalize">
                  {profile.goal.replace('_', ' ')}
                </span>
              )}
            </div>
          </div>
        </div>
      </article>

      {/* Grid of Workout & Nutrition widgets */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Today's Workout */}
        <section className="rounded-ui-lg border border-line-0 bg-bg-1 p-6 shadow-ui-card flex flex-col justify-between min-h-[180px]">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-text-0 flex items-center gap-2">
                <Dumbbell className="h-5 w-5 text-accent-0" />
                Today's Workout
              </h3>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                todaySession?.status === 'completed'
                  ? 'bg-semantic-success/10 text-semantic-success border border-semantic-success/20'
                  : todayRoutine
                  ? 'bg-accent-0/10 text-accent-0 border border-accent-0/20'
                  : 'bg-bg-2 text-text-2 border border-line-0'
              }`}>
                {todaySession?.status === 'completed' ? todaySession.status : todayRoutine ? 'Ready' : 'Rest Day'}
              </span>
            </div>
            {todayRoutine ? (
              <div className="mt-3">
                <p className="text-lg font-bold text-text-0">{todayRoutine.routine_name}</p>
                <div className="mt-2 space-y-1">
                  {todayRoutine.exercises.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between text-sm">
                      <span className="text-text-1">{ex.name}</span>
                      <span className="text-xs font-mono font-semibold text-accent-1">
                        {ex.sets}×{ex.reps}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : todaySession ? (
              <div className="mt-3">
                <p className="text-lg font-bold text-text-0">{todaySession.name}</p>
                <p className="text-xs text-text-2 mt-1">Scheduled for today</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-text-1">
                No workouts scheduled for today. Head to schedule to plan your week.
              </p>
            )}
          </div>
          <button
            onClick={() => navigate('/schedule')}
            className="mt-4 w-full h-10 rounded-ui-sm border border-line-0 bg-bg-2 hover:bg-bg-3 font-semibold text-text-0 transition-all duration-120"
          >
            Go to Schedule
          </button>
        </section>

        {/* Nutrition Summary */}
        <section className="rounded-ui-lg border border-line-0 bg-bg-1 p-6 shadow-ui-card flex flex-col justify-between min-h-[180px]">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-text-0 flex items-center gap-2">
                <Flame className="h-5 w-5 text-accent-1" />
                Today's Nutrition
              </h3>
              <span className="rounded-full bg-bg-2 px-2 py-0.5 text-xs font-semibold text-text-2 font-mono">
                {pPercent}% Protein Goal
              </span>
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-text-1">Protein Progress</span>
                <span className="text-accent-0 font-mono">{nutrition?.total_protein_g || 0}g / {targetProtein}g</span>
              </div>
              <div className="h-2 w-full rounded-full bg-bg-2 overflow-hidden border border-line-0">
                <div style={{ width: `${pPercent}%` }} className="h-full bg-accent-0 rounded-full"></div>
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate('/nutrition')}
            className="mt-4 w-full h-10 rounded-ui-sm border border-line-0 bg-bg-2 hover:bg-bg-3 font-semibold text-text-0 transition-all duration-120"
          >
            Log Meal
          </button>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
