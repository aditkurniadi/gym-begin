import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import { Apple, Plus, X, Trash2 } from 'lucide-react';

interface FoodSummary {
  date: string;
  total_protein_g: number;
  total_calories: number;
  total_carbs_g: number;
  total_fat_g: number;
  high_protein_servings: number;
}

interface FoodItem {
  id: string;
  name: string;
  brand: string;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  calories: number;
  serving_size_g: number;
}

interface FoodLogEntry {
  id: string;
  food_item: FoodItem;
  meal_type: string;
  servings: number;
  logged_at: string;
}

interface MealGroup {
  meal_type: string;
  items: FoodLogEntry[];
  calories: number;
  protein_g: number;
}

const Nutrition: React.FC = () => {
  const [summary, setSummary] = useState<FoodSummary | null>(null);
  const [logGroups, setLogGroups] = useState<MealGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showLogModal, setShowLogModal] = useState(false);

  const targets = {
    protein: 130,
    calories: 2000,
    carbs: 250,
    fat: 70,
  };

  const [foodName, setFoodName] = useState('');
  const [servingSize, setServingSize] = useState(100);
  const [protein, setProtein] = useState(25);
  const [carbs, setCarbs] = useState(5);
  const [fat, setFat] = useState(3);
  const [calories, setCalories] = useState(150);
  const [mealType, setMealType] = useState('lunch');
  const [servings, setServings] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  const fetchAllData = async () => {
    let hasError = false;
    try {
      const summaryRes = await api.get(`/nutrition/summary?date=${todayStr}`);
      setSummary(summaryRes.data);
    } catch (err: any) {
      hasError = true;
    }
    try {
      const logsRes = await api.get(`/nutrition/logs?date=${todayStr}`);
      setLogGroups(logsRes.data.data || []);
    } catch (err: any) {
      hasError = true;
    }
    if (hasError) {
      setError('Failed to load some nutrition data.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleLogFood = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await api.post('/nutrition/logs', {
        food_item: {
          external_id: '',
          brand: '',
          name: foodName,
          serving_size_g: Number(servingSize),
          protein_g: Number(protein),
          carbs_g: Number(carbs),
          fat_g: Number(fat),
          calories: Number(calories),
        },
        logged_date: todayStr,
        meal_type: mealType,
        servings: Number(servings),
      });

      setFoodName('');
      setServingSize(100);
      setProtein(25);
      setCarbs(5);
      setFat(3);
      setCalories(150);
      setMealType('lunch');
      setServings(1);

      setShowLogModal(false);
      await fetchAllData();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to log food.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    try {
      await api.delete(`/nutrition/logs/${logId}`);
      await fetchAllData();
    } catch (err: any) {
      setError('Failed to delete food log.');
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-6 w-1/4 rounded bg-bg-3"></div>
        <div className="h-48 rounded-ui-lg bg-bg-1"></div>
      </div>
    );
  }

  const pPercent = summary ? Math.min(Math.round((summary.total_protein_g / targets.protein) * 100), 100) : 0;
  const cPercent = summary ? Math.min(Math.round((summary.total_calories / targets.calories) * 100), 100) : 0;
  const carbPercent = summary ? Math.min(Math.round((summary.total_carbs_g / targets.carbs) * 100), 100) : 0;
  const fPercent = summary ? Math.min(Math.round((summary.total_fat_g / targets.fat) * 100), 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-text-0">
            Nutrition Tracker
          </h1>
          <p className="mt-1 text-sm text-text-2">
            Track daily macro progression and calories to reach your fitness goals.
          </p>
        </div>
        <button
          onClick={() => setShowLogModal(true)}
          className="flex h-10 items-center gap-1.5 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-4 hover:opacity-90 active:scale-95 transition-all duration-120 shadow-ui-button"
        >
          <Plus className="h-4 w-4" />
          Log Food
        </button>
      </div>

      {error && (
        <div className="rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline">Dismiss</button>
        </div>
      )}

      <section className="rounded-ui-lg border border-line-0 bg-bg-1 p-6 shadow-ui-card space-y-6">
        <div className="flex items-center gap-2 border-b border-line-0 pb-3">
          <Apple className="h-5 w-5 text-accent-0" />
          <h3 className="font-display text-base font-bold text-text-0">Today's Progress</h3>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-text-1">Protein</span>
              <span className="text-accent-0 font-mono">
                {summary?.total_protein_g || 0}g / {targets.protein}g ({pPercent}%)
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-bg-2 border border-line-0 overflow-hidden">
              <div
                style={{ width: `${pPercent}%` }}
                className="h-full rounded-full bg-accent-0 transition-all duration-320"
              ></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-text-1">Calories</span>
              <span className="text-accent-1 font-mono">
                {summary?.total_calories || 0} kcal / {targets.calories} kcal ({cPercent}%)
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-bg-2 border border-line-0 overflow-hidden">
              <div
                style={{ width: `${cPercent}%` }}
                className="h-full rounded-full bg-accent-1 transition-all duration-320"
              ></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-text-1">Carbs</span>
              <span className="text-accent-2 font-mono">
                {summary?.total_carbs_g || 0}g / {targets.carbs}g ({carbPercent}%)
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-bg-2 border border-line-0 overflow-hidden">
              <div
                style={{ width: `${carbPercent}%` }}
                className="h-full rounded-full bg-accent-2 transition-all duration-320"
              ></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-text-1">Fat</span>
              <span className="text-semantic-warning font-mono">
                {summary?.total_fat_g || 0}g / {targets.fat}g ({fPercent}%)
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-bg-2 border border-line-0 overflow-hidden">
              <div
                style={{ width: `${fPercent}%` }}
                className="h-full rounded-full bg-semantic-warning transition-all duration-320"
              ></div>
            </div>
          </div>
        </div>
      </section>

      {/* Food Logs by Meal Type */}
      <section className="space-y-4">
        <h3 className="font-display text-lg font-bold text-text-0">Today's Meals</h3>
        {logGroups.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-ui-lg border border-line-0 bg-bg-1 p-10 text-center shadow-ui-card">
            <Apple className="h-10 w-10 text-text-2 mb-3" />
            <p className="text-sm text-text-2">No food logged yet today. Tap Log Food to get started.</p>
          </div>
        ) : (
          logGroups.map((group) => (
            <div key={group.meal_type} className="rounded-ui-lg border border-line-0 bg-bg-1 shadow-ui-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line-0 px-5 py-3">
                <h4 className="font-display font-bold text-text-0 capitalize">{group.meal_type}</h4>
                <span className="text-xs text-text-2 font-mono">
                  {Math.round(group.calories)} kcal &middot; {Math.round(group.protein_g)}g protein
                </span>
              </div>
              <div className="divide-y divide-line-0">
                {group.items.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-text-0 truncate">{entry.food_item.name}</p>
                      <p className="text-xs text-text-2 font-mono">
                        {entry.food_item.protein_g}g protein &middot; {entry.food_item.carbs_g}g carbs &middot; {entry.food_item.fat_g}g fat &middot; {entry.food_item.calories} kcal
                        <span className="ml-2 text-text-3">&times;{entry.servings}</span>
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteLog(entry.id)}
                      className="ml-3 rounded-full p-1.5 text-text-3 hover:bg-bg-2 hover:text-semantic-danger transition-all duration-120 flex-shrink-0"
                      title="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Log Food Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg-0/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-ui-lg border border-line-0 bg-bg-1 p-6 shadow-ui-card-strong space-y-6">
            <div className="flex items-center justify-between border-b border-line-0 pb-3">
              <h3 className="font-display text-lg font-bold text-text-0">Log Food Item</h3>
              <button
                onClick={() => setShowLogModal(false)}
                className="rounded-full p-1.5 text-text-2 hover:bg-bg-2 hover:text-text-0 transition-all duration-120"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleLogFood} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-1 mb-1">Food Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Grilled Chicken Breast"
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 sm:text-sm"
                />
              </div>

              <div className="grid gap-3 grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-text-1 mb-1">Serving Size (g)</label>
                  <input
                    type="number"
                    required
                    value={servingSize}
                    onChange={(e) => setServingSize(parseFloat(e.target.value) || 0)}
                    className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-1 mb-1">Servings</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={servings}
                    onChange={(e) => setServings(parseFloat(e.target.value) || 0)}
                    className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-text-1 mb-1">Protein (g)</label>
                  <input
                    type="number"
                    required
                    value={protein}
                    onChange={(e) => setProtein(parseFloat(e.target.value) || 0)}
                    className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-1 mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    required
                    value={calories}
                    onChange={(e) => setCalories(parseFloat(e.target.value) || 0)}
                    className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-text-1 mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    required
                    value={carbs}
                    onChange={(e) => setCarbs(parseFloat(e.target.value) || 0)}
                    className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-1 mb-1">Fat (g)</label>
                  <input
                    type="number"
                    required
                    value={fat}
                    onChange={(e) => setFat(parseFloat(e.target.value) || 0)}
                    className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-1 mb-1">Meal Type</label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  className="block w-full h-10 rounded-ui-sm border border-line-1 bg-bg-2 px-3 text-text-0 focus:outline-none focus:border-accent-0 transition-all duration-120 sm:text-sm"
                >
                  <option value="breakfast" className="bg-bg-1">Breakfast</option>
                  <option value="lunch" className="bg-bg-1">Lunch</option>
                  <option value="dinner" className="bg-bg-1">Dinner</option>
                  <option value="snack" className="bg-bg-1">Snack</option>
                </select>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="h-10 rounded-ui-sm border border-line-1 bg-bg-2 hover:bg-bg-3 font-semibold text-text-0 px-4 transition-all duration-120"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 rounded-ui-sm bg-accent-0 text-bg-0 font-bold px-5 shadow-ui-button hover:opacity-90 transition-all duration-120 disabled:opacity-50"
                >
                  {submitting ? 'Logging...' : 'Log Food'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Nutrition;
