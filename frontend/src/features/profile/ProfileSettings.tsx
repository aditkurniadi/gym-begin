import React, { useState, useEffect } from 'react';
import api from '../../lib/api';

interface ProfileData {
  display_name: string;
  experience_level: string;
  goal: string;
  body_weight_kg: number | '';
  training_days_per_week: number | '';
}

export const ProfileSettings: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  const [formData, setFormData] = useState<ProfileData>({
    display_name: '',
    experience_level: 'beginner',
    goal: 'general_fitness',
    body_weight_kg: '',
    training_days_per_week: 3,
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/profile');
        const data = response.data;
        setFormData({
          display_name: data.display_name || '',
          experience_level: data.experience_level || 'beginner',
          goal: data.goal || 'general_fitness',
          body_weight_kg: data.body_weight_kg || '',
          training_days_per_week: data.training_days_per_week || 3,
        });
      } catch (err: any) {
        setError(err.response?.data?.error?.message || 'Failed to load profile data');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'body_weight_kg' || name === 'training_days_per_week') {
      const numVal = value === '' ? '' : Number(value);
      setFormData((prev) => ({ ...prev, [name]: numVal }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      await api.patch('/profile', {
        display_name: formData.display_name || undefined,
        experience_level: formData.experience_level,
        goal: formData.goal,
        body_weight_kg: formData.body_weight_kg === '' ? undefined : formData.body_weight_kg,
        training_days_per_week: formData.training_days_per_week === '' ? undefined : formData.training_days_per_week,
        onboarding_completed: true
      });
      setSuccess(true);

      setTimeout(() => {
        setSuccess(false);
      }, 3000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-text-2">
        <div className="animate-pulse">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl p-4 pb-24 sm:p-6 lg:p-8 lg:pb-8">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-text-0">Profile Settings</h1>
        <p className="mt-1 text-sm text-text-2">
          Update your profile so we can generate the best workout plans for you.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-ui-sm border border-semantic-danger/30 bg-semantic-danger/10 p-4 text-sm text-semantic-danger">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 animate-pulse rounded-ui-sm border border-semantic-success/30 bg-semantic-success/10 p-4 text-sm text-semantic-success">
          Profile updated successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-5 rounded-ui-lg border border-line-0 bg-bg-1 p-6 shadow-ui-card">
          <div>
            <label className="mb-2 block text-sm font-semibold text-text-1">Display Name</label>
            <input
              type="text"
              name="display_name"
              value={formData.display_name}
              onChange={handleChange}
              placeholder="e.g. John Doe"
              className="block h-11 w-full rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm"
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-text-1">Body Weight (kg)</label>
              <input
                type="number"
                name="body_weight_kg"
                value={formData.body_weight_kg}
                onChange={handleChange}
                placeholder="e.g. 75"
                step="0.1"
                min="30"
                max="300"
                className="block h-11 w-full rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-text-1">Training Days / Week</label>
              <input
                type="number"
                name="training_days_per_week"
                value={formData.training_days_per_week}
                onChange={handleChange}
                min="2"
                max="6"
                className="block h-11 w-full rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 placeholder-text-2 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm"
              />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-text-1">Experience Level</label>
              <select
                name="experience_level"
                value={formData.experience_level}
                onChange={handleChange}
                className="block h-11 w-full rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm"
              >
                <option value="beginner" className="bg-bg-1">Beginner</option>
                <option value="intermediate" className="bg-bg-1">Intermediate</option>
                <option value="advanced" className="bg-bg-1">Advanced</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-text-1">Primary Goal</label>
              <select
                name="goal"
                value={formData.goal}
                onChange={handleChange}
                className="block h-11 w-full rounded-ui-sm border border-line-1 bg-bg-2 px-4 text-text-0 focus:border-accent-0 focus:outline-none focus:ring-1 focus:ring-accent-0 transition-all duration-120 sm:text-sm"
              >
                <option value="general_fitness" className="bg-bg-1">General Fitness</option>
                <option value="muscle_gain" className="bg-bg-1">Muscle Gain</option>
                <option value="fat_loss" className="bg-bg-1">Fat Loss</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="flex h-11 min-w-[140px] items-center justify-center rounded-ui-sm bg-accent-0 px-6 font-bold text-bg-0 shadow-ui-button transition-all duration-120 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-bg-0/30 border-t-bg-0"></span>
            ) : (
              'Save Profile'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};