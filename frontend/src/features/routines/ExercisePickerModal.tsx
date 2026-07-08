import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import { Search, X } from 'lucide-react';

interface Muscle {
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
}

interface ExercisePickerModalProps {
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
}

const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({ onSelect, onClose }) => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState('');

  const muscleGroups = [
    { name: 'All Muscles', value: '' },
    { name: 'Chest', value: 'chest' },
    { name: 'Back', value: 'back' },
    { name: 'Shoulders', value: 'shoulders' },
    { name: 'Arms', value: 'arms' },
    { name: 'Legs', value: 'legs' },
    { name: 'Core', value: 'core' },
  ];

  useEffect(() => {
    const fetchExercises = async () => {
      setLoading(true);
      try {
        const params: Record<string, string | number> = { limit: 100 };
        if (search) params.search = search;
        if (muscle) params.muscle = muscle;
        const response = await api.get('/exercises', { params });
        setExercises(response.data.data);
      } catch {
        setExercises([]);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchExercises, 200);
    return () => clearTimeout(timer);
  }, [search, muscle]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-ui-lg border border-line-0 bg-bg-1 shadow-ui-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line-0 px-6 py-4">
          <h2 className="font-display text-lg font-bold text-text-0">Choose Exercise</h2>
          <button onClick={onClose} className="p-1.5 rounded-ui-sm text-text-2 hover:bg-bg-2 hover:text-text-0 transition-all duration-120">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-3 border-b border-line-0 px-6 py-4 sm:grid-cols-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-2" />
            <input
              type="text"
              placeholder="Search exercises..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 pl-9 pr-4 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 text-sm"
            />
          </div>
          <select
            value={muscle}
            onChange={(e) => setMuscle(e.target.value)}
            className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 text-sm"
          >
            {muscleGroups.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-bg-1">{opt.name}</option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="animate-pulse h-16 rounded-ui-sm bg-bg-2"></div>
              ))}
            </div>
          ) : exercises.length === 0 ? (
            <p className="text-center text-sm text-text-2 py-8">No exercises found.</p>
          ) : (
            <div className="space-y-2">
              {exercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => onSelect(ex)}
                  className="w-full text-left rounded-ui-sm border border-line-0 bg-bg-2 hover:border-accent-0/50 hover:bg-bg-2/80 px-4 py-3 transition-all duration-120 group"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-display font-bold text-text-0 text-sm">{ex.name}</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-accent-1 font-semibold">
                          {ex.movement_pattern}
                        </span>
                        {ex.primary_muscles.slice(0, 2).map((m) => (
                          <span key={m.slug} className="rounded-full bg-bg-3 px-2 py-0.5 text-[10px] font-semibold text-text-1">
                            {m.name}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="text-xs text-accent-0 opacity-0 group-hover:opacity-100 transition-all duration-120 font-semibold">
                      Select
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExercisePickerModal;
