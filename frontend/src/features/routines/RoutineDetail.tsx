import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import ExercisePickerModal from './ExercisePickerModal';
import { ArrowLeft, PlusCircle, Trash2, Edit3, GripVertical } from 'lucide-react';

interface RoutineExercise {
  id: string;
  exercise_id: string;
  slug: string;
  name: string;
  media_url: string;
  sets: number;
  reps: number;
  rest_seconds: number;
  order: number;
}

interface Routine {
  id: string;
  name: string;
  description: string;
  exercise_count: number;
  exercises: RoutineExercise[];
}

interface ExerciseOption {
  id: string;
  slug: string;
  name: string;
  difficulty: string;
  movement_pattern: string;
  primary_muscles: { name: string; slug: string }[];
}

const RoutineDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editSets, setEditSets] = useState(3);
  const [editReps, setEditReps] = useState(10);
  const [editRest, setEditRest] = useState(90);
  const [saving, setSaving] = useState(false);

  const fetchRoutine = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/routines/${id}`);
      setRoutine(response.data.data);
    } catch {
      setError('Failed to load routine.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutine();
  }, [id]);

  const handleAddExercise = async (exercise: ExerciseOption) => {
    setSaving(true);
    try {
      const res = await api.post(`/routines/${id}/exercises`, {
        exercise_id: exercise.id,
        sets: 3,
        reps: 10,
        rest_seconds: 90,
      });
      setRoutine((prev) =>
        prev
          ? {
              ...prev,
              exercises: [
                ...prev.exercises,
                { ...res.data.data, slug: exercise.slug, name: exercise.name, media_url: '' },
              ],
              exercise_count: prev.exercise_count + 1,
            }
          : prev
      );
      setShowPicker(false);
    } catch {
      setError('Failed to add exercise.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveExercise = async (exerciseId: string) => {
    if (!window.confirm('Remove this exercise?')) return;
    try {
      await api.delete(`/routines/${id}/exercises/${exerciseId}`);
      setRoutine((prev) =>
        prev
          ? {
              ...prev,
              exercises: prev.exercises.filter((e) => e.id !== exerciseId),
              exercise_count: prev.exercise_count - 1,
            }
          : prev
      );
    } catch {
      setError('Failed to remove exercise.');
    }
  };

  const startEditing = (ex: RoutineExercise) => {
    setEditing(ex.id);
    setEditSets(ex.sets);
    setEditReps(ex.reps);
    setEditRest(ex.rest_seconds);
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await api.put(`/routines/${id}/exercises/${editing}`, {
        sets: editSets,
        reps: editReps,
        rest_seconds: editRest,
        order: 0,
      });
      setRoutine((prev) =>
        prev
          ? {
              ...prev,
              exercises: prev.exercises.map((e) =>
                e.id === editing
                  ? {
                      ...e,
                      sets: res.data.data.sets,
                      reps: res.data.data.reps,
                      rest_seconds: res.data.data.rest_seconds,
                    }
                  : e
              ),
            }
          : prev
      );
      setEditing(null);
    } catch {
      setError('Failed to update exercise.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-6 w-16 rounded bg-bg-3"></div>
        <div className="h-8 w-1/3 rounded bg-bg-3"></div>
        <div className="h-4 w-1/2 rounded bg-bg-3"></div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-ui-lg bg-bg-1"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!routine) {
    return (
      <div className="text-center py-12">
        <p className="text-text-2">{error || 'Routine not found.'}</p>
        <button onClick={() => navigate('/routines')} className="mt-4 text-accent-0 underline text-sm">
          Back to routines
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/routines')}
        className="flex items-center gap-1.5 text-sm font-semibold text-text-2 hover:text-text-0 transition-all duration-120"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Routines
      </button>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">{routine.name}</h1>
          {routine.description && <p className="mt-1 text-sm text-text-2">{routine.description}</p>}
          <p className="mt-1 text-xs font-mono font-semibold text-text-2">
            {routine.exercise_count} {routine.exercise_count === 1 ? 'exercise' : 'exercises'}
          </p>
        </div>
        <button
          onClick={() => setShowPicker(true)}
          disabled={saving}
          className="flex h-11 items-center gap-2 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-5 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120 disabled:opacity-50"
        >
          <PlusCircle className="h-5 w-5" />
          Add Exercise
        </button>
      </div>

      {error && (
        <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">
          {error}
        </div>
      )}

      {routine.exercises.length === 0 ? (
        <div className="rounded-ui-lg border border-line-0 bg-bg-1 p-12 text-center space-y-4">
          <GripVertical className="h-12 w-12 text-text-2 mx-auto" />
          <h2 className="font-display text-lg font-bold text-text-0">No Exercises Yet</h2>
          <p className="text-sm text-text-2">Add exercises to build your routine.</p>
          <button
            onClick={() => setShowPicker(true)}
            className="h-11 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-6 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120"
          >
            Add Exercise
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {routine.exercises.map((ex, idx) => (
            <div
              key={ex.id}
              className="rounded-ui-lg border border-line-0 bg-bg-1 p-5 shadow-ui-card"
            >
              {editing === ex.id ? (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-bold text-text-0">
                    {idx + 1}. {ex.name}
                  </h3>
                  <div className="grid gap-4 grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-text-2 mb-1">Sets</label>
                      <input
                        type="number"
                        value={editSets}
                        onChange={(e) => setEditSets(parseInt(e.target.value) || 1)}
                        min={1}
                        className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 text-center font-mono font-semibold focus:outline-none focus:border-accent-0 transition-all duration-120"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-text-2 mb-1">Reps</label>
                      <input
                        type="number"
                        value={editReps}
                        onChange={(e) => setEditReps(parseInt(e.target.value) || 1)}
                        min={1}
                        className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 text-center font-mono font-semibold focus:outline-none focus:border-accent-0 transition-all duration-120"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-text-2 mb-1">Rest (sec)</label>
                      <input
                        type="number"
                        value={editRest}
                        onChange={(e) => setEditRest(parseInt(e.target.value) || 0)}
                        min={0}
                        className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 text-center font-mono font-semibold focus:outline-none focus:border-accent-0 transition-all duration-120"
                      />
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={saveEdit}
                      disabled={saving}
                      className="h-9 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-4 text-sm hover:opacity-90 active:scale-95 transition-all duration-120 disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      onClick={() => setEditing(null)}
                      className="h-9 rounded-ui-sm border border-line-1 bg-bg-2 hover:bg-bg-3 font-semibold text-text-0 px-4 text-sm transition-all duration-120"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-accent-1">#{idx + 1}</span>
                      <h3 className="font-display text-lg font-bold text-text-0 truncate">{ex.name}</h3>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono font-semibold">
                      <span className="text-accent-0">{ex.sets} Sets</span>
                      <span className="text-accent-0">{ex.reps} Reps</span>
                      <span className="text-text-2">{ex.rest_seconds}s Rest</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => startEditing(ex)}
                      className="p-2 rounded-ui-sm text-text-2 hover:text-accent-0 hover:bg-bg-2 transition-all duration-120"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleRemoveExercise(ex.id)}
                      className="p-2 rounded-ui-sm text-text-2 hover:text-semantic-danger hover:bg-bg-2 transition-all duration-120"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showPicker && <ExercisePickerModal onSelect={handleAddExercise} onClose={() => setShowPicker(false)} />}
    </div>
  );
};

export default RoutineDetail;
