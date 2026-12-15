grant delete on public.predictions to authenticated;

drop policy if exists "Users can delete their own predictions before kickoff" on public.predictions;
create policy "Users can delete their own predictions before kickoff"
  on public.predictions
  for delete
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.fixtures f
      where f.id = predictions.fixture_id
        and f.kickoff_at > now()
    )
  );
