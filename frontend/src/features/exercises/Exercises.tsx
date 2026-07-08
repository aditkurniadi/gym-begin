import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import { PlusCircle, Edit3, Trash2 } from 'lucide-react';

interface Muscle {
  name: string;
  slug: string;
  group: string;
}

interface Equipment {
  name: string;
  slug: string;
}

interface Exercise {
  id: string;
  slug: string;
  name: string;
  difficulty: string;
  movement_pattern: string;
  primary_muscles: Muscle[];
  equipment: Equipment[];
  thumbnail_url?: string;
  notes?: string;
}

interface MyExercise {
  id: string;
  slug: string;
  name: string;
  description: string;
  difficulty: string;
  movement_pattern: string;
  notes: string;
  thumbnail_url: string;
}

const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const MOVEMENT_PATTERNS = ['push', 'pull', 'hinge', 'squat', 'carry', 'core'];

const Exercises: React.FC = () => {
  const [tab, setTab] = useState<'library' | 'mine'>('library');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Library filters
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState('');
  const [equipment, setEquipment] = useState('');

  // My exercises
  const [myExercises, setMyExercises] = useState<MyExercise[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', difficulty: 'beginner', movement_pattern: 'push', notes: '' });
  const [saving, setSaving] = useState(false);

  const muscleGroups = [
    { name: 'All Muscles', value: '' },
    { name: 'Chest', value: 'chest' },
    { name: 'Back', value: 'back' },
    { name: 'Shoulders', value: 'shoulders' },
    { name: 'Arms', value: 'arms' },
    { name: 'Legs', value: 'legs' },
    { name: 'Core', value: 'core' },
  ];

  const equipmentOptions = [
    { name: 'All Equipment', value: '' },
    { name: 'Dumbbell', value: 'dumbbell' },
    { name: 'Barbell', value: 'barbell' },
    { name: 'Bench', value: 'bench' },
    { name: 'Bodyweight', value: 'bodyweight' },
  ];

  useEffect(() => {
    if (tab !== 'library') return;
    const fetchExercises = async () => {
      setLoading(true);
      try {
        const params: Record<string, string | number> = { limit: 50 };
        if (search) params.search = search;
        if (muscle) params.muscle = muscle;
        if (equipment) params.equipment = equipment;
        const response = await api.get('/exercises', { params });
        setExercises(response.data.data);
      } catch {
        setError('Failed to fetch exercises.');
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(fetchExercises, 300);
    return () => clearTimeout(timer);
  }, [search, muscle, equipment, tab]);

  useEffect(() => {
    if (tab !== 'mine') return;
    fetchMyExercises();
  }, [tab]);

  const fetchMyExercises = async () => {
    setLoadingMine(true);
    try {
      const response = await api.get('/exercises?created_by_me=true');
      setMyExercises(response.data.data || []);
    } catch {
      setError('Failed to load your exercises.');
    } finally {
      setLoadingMine(false);
    }
  };

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await api.post('/exercises', form);
      setForm({ name: '', description: '', difficulty: 'beginner', movement_pattern: 'push', notes: '' });
      setShowForm(false);
      await fetchMyExercises();
    } catch {
      setError('Failed to create exercise.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (slug: string) => {
    setSaving(true);
    try {
      await api.put(`/exercises/${slug}`, form);
      setEditingSlug(null);
      setShowForm(false);
      await fetchMyExercises();
    } catch {
      setError('Failed to update exercise.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slug: string) => {
    if (!window.confirm('Delete this exercise?')) return;
    try {
      await api.delete(`/exercises/${slug}`);
      await fetchMyExercises();
    } catch {
      setError('Failed to delete exercise.');
    }
  };

  const startEdit = (ex: MyExercise) => {
    setForm({ name: ex.name, description: ex.description, difficulty: ex.difficulty, movement_pattern: ex.movement_pattern, notes: ex.notes || '' });
    setEditingSlug(ex.slug);
    setShowForm(true);
  };

  const tabBar = (
    <div className="flex gap-1 rounded-ui-lg border border-line-0 bg-bg-1 p-1 w-fit">
      <button onClick={() => setTab('library')}
        className={`rounded-ui-sm px-4 py-2 text-sm font-semibold transition-all duration-120 ${tab === 'library' ? 'bg-accent-0 text-bg-0' : 'text-text-2 hover:text-text-0'}`}>
        Library
      </button>
      <button onClick={() => setTab('mine')}
        className={`rounded-ui-sm px-4 py-2 text-sm font-semibold transition-all duration-120 ${tab === 'mine' ? 'bg-accent-0 text-bg-0' : 'text-text-2 hover:text-text-0'}`}>
        My Exercises
      </button>
    </div>
  );

  if (tab === 'mine') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">My Exercises</h1>
            <p className="mt-1 text-sm text-text-2">Create and manage your own custom exercises.</p>
          </div>
          <div className="flex items-center gap-3">
            {tabBar}
            <button onClick={() => { setShowForm(true); setEditingSlug(null); setForm({ name: '', description: '', difficulty: 'beginner', movement_pattern: 'push', notes: '' }); }}
              className="flex h-10 items-center gap-2 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-4 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120">
              <PlusCircle className="h-4 w-4" />
              New
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">{error}</div>
        )}

        {showForm && (
          <div className="rounded-ui-lg border border-line-0 bg-bg-1 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-text-0">{editingSlug ? 'Edit Exercise' : 'New Exercise'}</h2>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Name</label>
              <input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Bulgarian Split Squat"
                className="block w-full h-11 rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Description</label>
              <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={2}
                className="block w-full rounded-ui-sm border border-line-1 bg-bg-2 px-4 py-2.5 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm resize-none" />
            </div>
            <div className="grid gap-4 grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Difficulty</label>
                <select value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value }))}
                  className="block w-full h-11 rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm">
                  {DIFFICULTIES.map((d) => <option key={d} value={d} className="bg-bg-1 capitalize">{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Movement Pattern</label>
                <select value={form.movement_pattern} onChange={(e) => setForm((f) => ({ ...f, movement_pattern: e.target.value }))}
                  className="block w-full h-11 rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm">
                  {MOVEMENT_PATTERNS.map((p) => <option key={p} value={p} className="bg-bg-1 capitalize">{p.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={2}
                className="block w-full rounded-ui-sm border border-line-1 bg-bg-2 px-4 py-2.5 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm resize-none" />
            </div>
            <div className="flex gap-3">
              <button onClick={editingSlug ? () => handleUpdate(editingSlug) : handleCreate}
                disabled={saving || !form.name.trim()}
                className="h-10 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-5 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120 disabled:opacity-50">
                {saving ? 'Saving...' : editingSlug ? 'Update' : 'Create'}
              </button>
              <button onClick={() => { setShowForm(false); setEditingSlug(null); }}
                className="h-10 rounded-ui-sm border border-line-1 bg-bg-2 hover:bg-bg-3 font-semibold text-text-0 px-5 transition-all duration-120">
                Cancel
              </button>
            </div>
          </div>
        )}

        {loadingMine ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse rounded-ui-lg border border-line-0 bg-bg-1 p-5 space-y-4">
                <div className="h-5 w-2/3 rounded bg-bg-3"></div>
                <div className="h-4 w-full rounded bg-bg-3"></div>
              </div>
            ))}
          </div>
        ) : myExercises.length === 0 ? (
          <div className="rounded-ui-lg border border-line-0 bg-bg-1 p-12 text-center space-y-4">
            <h2 className="font-display text-lg font-bold text-text-0">No Custom Exercises</h2>
            <p className="text-sm text-text-2">Create your own exercises to use in your routines.</p>
            <button onClick={() => { setShowForm(true); setEditingSlug(null); }}
              className="h-11 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-6 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120">
              Create Exercise
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {myExercises.map((ex) => (
              <article key={ex.id} className="rounded-ui-lg border border-line-0 bg-bg-1 p-5 shadow-ui-card flex flex-col justify-between">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-1 font-semibold">
                    {ex.movement_pattern} • {ex.difficulty}
                  </span>
                  <h3 className="font-display text-lg font-bold text-text-0 mt-1">{ex.name}</h3>
                  {ex.description && <p className="mt-2 text-xs text-text-2 line-clamp-2">{ex.description}</p>}
                </div>
                <div className="mt-4 flex items-center justify-end gap-2">
                  <button onClick={() => startEdit(ex)}
                    className="p-1.5 rounded-ui-sm text-text-2 hover:text-accent-0 hover:bg-bg-2 transition-all duration-120">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDelete(ex.slug)}
                    className="p-1.5 rounded-ui-sm text-text-2 hover:text-semantic-danger hover:bg-bg-2 transition-all duration-120">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">Exercise Library</h1>
          <p className="mt-1 text-sm text-text-2">Browse movements, filter by target muscle groups or gear, and view setup guides.</p>
        </div>
        {tabBar}
      </div>

      {error && (
        <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">{error}</div>
      )}

      <div className="grid gap-4 rounded-ui-lg border border-line-0 bg-bg-1 p-4 md:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Search</label>
          <input type="text" placeholder="Search exercises..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full h-11 rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Muscle Group</label>
          <select value={muscle} onChange={(e) => setMuscle(e.target.value)}
            className="block w-full h-11 rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm">
            {muscleGroups.map((opt) => <option key={opt.value} value={opt.value} className="bg-bg-1">{opt.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Equipment</label>
          <select value={equipment} onChange={(e) => setEquipment(e.target.value)}
            className="block w-full h-11 rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm">
            {equipmentOptions.map((opt) => <option key={opt.value} value={opt.value} className="bg-bg-1">{opt.name}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="animate-pulse rounded-ui-lg border border-line-0 bg-bg-1 p-5 space-y-4">
              <div className="h-4 w-1/3 rounded bg-bg-3"></div>
              <div className="h-6 w-3/4 rounded bg-bg-3"></div>
              <div className="h-4 w-1/2 rounded bg-bg-3"></div>
            </div>
          ))}
        </div>
      ) : exercises.length === 0 ? (
        <div className="rounded-ui-lg border border-line-0 bg-bg-1 p-12 text-center text-text-2">
          <p className="text-sm">No exercises match your criteria.</p>
          <button onClick={() => { setSearch(''); setMuscle(''); setEquipment(''); }}
            className="mt-4 rounded-ui-sm border border-line-1 bg-bg-2 px-4 py-2 text-xs font-semibold text-text-0 hover:bg-bg-3 transition-all duration-120">
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {exercises.map((exercise) => (
            <article key={exercise.id}
              className="rounded-ui-lg border border-line-0 bg-bg-1 p-5 shadow-ui-card hover:border-line-1 transition-all duration-120 flex flex-col justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-1 font-semibold">
                  {exercise.movement_pattern} • {exercise.difficulty}
                </span>
                <h3 className="font-display text-lg font-bold text-text-0 mt-1">{exercise.name}</h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {exercise.primary_muscles.map((m) => (
                    <span key={m.slug} className="rounded-full bg-bg-2 border border-line-0 px-2 py-0.5 text-[11px] font-semibold text-text-1">{m.name}</span>
                  ))}
                  {exercise.equipment.map((eq) => (
                    <span key={eq.slug} className="rounded-full bg-bg-2 border border-line-0 px-2 py-0.5 text-[11px] font-semibold text-accent-0">{eq.name}</span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default Exercises;
