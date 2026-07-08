import React from 'react';

export const ExercisesPlaceholder: React.FC = () => (
  <div className="space-y-4">
    <h1 className="font-display text-2xl font-bold text-text-0">Exercise Catalog</h1>
    <p className="text-text-2 text-sm">Under development. Exercise catalog browse and variations will be implemented in the next slice.</p>
  </div>
);

export const SchedulePlaceholder: React.FC = () => (
  <div className="space-y-4">
    <h1 className="font-display text-2xl font-bold text-text-0">Weekly Plan & Workout Schedule</h1>
    <p className="text-text-2 text-sm">Under development. Smart scheduling, template sessions, and active workout flows will be implemented in the next slice.</p>
  </div>
);

export const NutritionPlaceholder: React.FC = () => (
  <div className="space-y-4">
    <h1 className="font-display text-2xl font-bold text-text-0">Daily Food & Nutrition Log</h1>
    <p className="text-text-2 text-sm">Under development. Food database search and macro progression trackers will be implemented in the next slice.</p>
  </div>
);
