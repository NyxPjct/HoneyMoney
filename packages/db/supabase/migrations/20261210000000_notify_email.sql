-- HoneyMoney — opt-out of "your agents finished" e-mails (sent only when the instance has SMTP).
alter table public.profiles add column notify_email boolean not null default true;
grant update (notify_email) on public.profiles to authenticated;
