import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { PlusCircle, Dumbbell, ArrowRight, Trash2 } from 'lucide-react';

interface Routine {
  id: string;
  name: string;
  description: string;
  exercise_count: number;
}

const Routines: React.FC = () => {
  const navigate = useNavigate();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchRoutines = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/routines');
      setRoutines(response.data.data);
    } catch {
      setError('Failed to load routines.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutines();
  }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await api.post('/routines', { name: newName.trim(), description: newDesc.trim() || null });
      setRoutines((prev) => [...prev, res.data.data]);
      setNewName('');
      setNewDesc('');
      setShowCreate(false);
    } catch {
      setError('Failed to create routine.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this routine?')) return;
    try {
      await api.delete(`/routines/${id}`);
      setRoutines((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError('Failed to delete routine.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">My Routines</h1>
          <p className="mt-1 text-sm text-text-2">
            Create and manage custom workout routines.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex h-11 items-center gap-2 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-5 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120"
        >
          <PlusCircle className="h-5 w-5" />
          New Routine
        </button>
      </div>

      {error && (
        <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">
          {error}
        </div>
      )}

      {showCreate && (
        <div className="rounded-ui-lg border border-line-0 bg-bg-1 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-text-0">Create Routine</h2>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Push Day"
              className="block w-full h-11 rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-text-2 mb-1.5">Description (optional)</label>
            <textarea
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Brief description..."
              rows={2}
              className="block w-full rounded-ui-sm border border-line-1 bg-bg-2 px-4 py-2.5 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm resize-none"
            />
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleCreate}
              disabled={creating || !newName.trim()}
              className="h-10 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-5 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120 disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create'}
            </button>
            <button
              onClick={() => setShowCreate(false)}
              className="h-10 rounded-ui-sm border border-line-1 bg-bg-2 hover:bg-bg-3 font-semibold text-text-0 px-5 transition-all duration-120"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse rounded-ui-lg border border-line-0 bg-bg-1 p-6 space-y-4">
              <div className="h-5 w-2/3 rounded bg-bg-3"></div>
              <div className="h-4 w-full rounded bg-bg-3"></div>
              <div className="h-4 w-1/3 rounded bg-bg-3"></div>
            </div>
          ))}
        </div>
      ) : routines.length === 0 ? (
        <div className="rounded-ui-lg border border-line-0 bg-bg-1 p-12 text-center space-y-4">
          <Dumbbell className="h-12 w-12 text-text-2 mx-auto" />
          <h2 className="font-display text-lg font-bold text-text-0">No Routines Yet</h2>
          <p className="text-sm text-text-2 max-w-sm mx-auto">
            Create your first custom workout routine to organize exercises your way.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="h-11 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-6 shadow-ui-button hover:opacity-90 active:scale-95 transition-all duration-120"
          >
            Create Routine
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {routines.map((routine) => (
            <article
              key={routine.id}
              onClick={() => navigate(`/routines/${routine.id}`)}
              className="rounded-ui-lg border border-line-0 bg-bg-1 p-6 shadow-ui-card hover:border-line-1 hover:shadow-ui-glow cursor-pointer transition-all duration-120 flex flex-col justify-between group"
            >
              <div>
                <h3 className="font-display text-lg font-bold text-text-0">{routine.name}</h3>
                {routine.description && (
                  <p className="mt-1 text-sm text-text-2 line-clamp-2">{routine.description}</p>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-text-2 font-mono">
                  {routine.exercise_count} {routine.exercise_count === 1 ? 'exercise' : 'exercises'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => handleDelete(routine.id, e)}
                    className="p-2 rounded-ui-sm text-text-2 hover:text-semantic-danger hover:bg-bg-2 transition-all duration-120"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <ArrowRight className="h-4 w-4 text-accent-0 opacity-0 group-hover:opacity-100 transition-all duration-120" />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default Routines;
