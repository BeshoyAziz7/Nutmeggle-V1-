alter table public.predictions
  drop constraint if exists predictions_home_pred_max,
  drop constraint if exists predictions_away_pred_max,
  drop constraint if exists predictions_points_range;

alter table public.predictions
  add constraint predictions_home_pred_max check (home_pred <= 9) not valid,
  add constraint predictions_away_pred_max check (away_pred <= 9) not valid,
  add constraint predictions_points_range
    check (points is null or points in (0, 1, 2)) not valid;

comment on constraint predictions_home_pred_max on public.predictions is
  'Home scoreline cannot exceed 9, matching MAX_SCORE in the app.';
comment on constraint predictions_away_pred_max on public.predictions is
  'Away scoreline cannot exceed 9, matching MAX_SCORE in the app.';
comment on constraint predictions_points_range on public.predictions is
  'Points are only ever 0, 1, 2 or null; the scoring job writes them.';
