-- Schedule follow-ups (daily at 09:00 UTC)
-- Requires pg_cron + pg_net on Supabase.
select
  cron.schedule(
    'send-followups-daily',
    '0 9 * * *',
    $$
      select net.http_post(
        'http://host.docker.internal:54321/functions/v1/send-followups',
        '{}',
        'application/json'
      );
    $$
  );
