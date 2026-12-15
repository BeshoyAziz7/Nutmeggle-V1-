alter table public.predictions
  alter column points drop default,
  alter column points drop not null;

comment on column public.predictions.points is
  '2 exact, 1 correct result, 0 wrong; null until the scoring job runs. Written only by the scoring job (service role).';

update public.predictions p
set points = null
from public.fixtures f
where f.id = p.fixture_id
  and f.status <> 'finished';

select public.score_fixtures();
