-- Career Coach data layer (O*NET + BLS). Run this in the Supabase SQL editor.

create extension if not exists vector;

create table if not exists occupations (
  soc_code     text primary key,
  title        text not null,
  description  text default '',
  tasks        text[] default '{}',
  skills       text[] default '{}',
  knowledge    text[] default '{}',
  interests    text[] default '{}',
  education    text,
  experience   text,
  on_job_training text,
  related      jsonb,
  work_context text[],
  automation   text,
  growth_pct   numeric,
  median_wage  numeric,
  outlook      text,
  alt_titles   text[] default '{}',
  search_text  text default '',
  -- gte-small embeddings are 384-dim; change if you use another model.
  embedding    vector(384)
);

-- Full-text search over search_text (used by the app's placeholder retrieval).
create index if not exists occupations_fts
  on occupations using gin (to_tsvector('english', search_text));

-- Vector index for semantic retrieval (build after rows are loaded).
create index if not exists occupations_embedding
  on occupations using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- NEXT (data-pipeline step): add a hybrid_search RPC that combines
-- full-text rank with vector cosine similarity and returns the top matches.

-- Ranked search: title weighted highest, alt-titles next, everything else last.
-- Words are OR-matched so a natural-language question still finds the right
-- occupation, and results are ordered by relevance.
create or replace function search_occupations(q text, k int default 5)
returns setof occupations
language sql stable
as $$
  with query as (
    select replace(websearch_to_tsquery('english', q)::text, '&', '|')::tsquery as tsq
  )
  select o.*
  from occupations o, query
  where query.tsq is not null
    and query.tsq::text <> ''
    and (
      setweight(to_tsvector('english', coalesce(o.title, '')), 'A')
      || setweight(to_tsvector('english', coalesce(array_to_string(o.alt_titles, ' '), '')), 'B')
      || setweight(to_tsvector('english', coalesce(o.search_text, '')), 'D')
    ) @@ query.tsq
  order by ts_rank(
    setweight(to_tsvector('english', coalesce(o.title, '')), 'A')
    || setweight(to_tsvector('english', coalesce(array_to_string(o.alt_titles, ' '), '')), 'B')
    || setweight(to_tsvector('english', coalesce(o.search_text, '')), 'D'),
    query.tsq
  ) desc
  limit k;
$$;
