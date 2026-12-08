-- HoneyMoney — two on-demand agents: the Producer (writes the product) and the Promoter
-- (organic promotion kit). Their runs live in agent_runs like every other agent.

alter type public.agent_name add value if not exists 'producer';
alter type public.agent_name add value if not exists 'promoter';

-- A written e-book is larger than the other deliverables; allow the owner to edit it.
alter table public.agent_runs drop constraint if exists agent_runs_edited_output_check;
alter table public.agent_runs
  add constraint agent_runs_edited_output_check
  check (edited_output is null or pg_column_size(edited_output) <= 524288);
