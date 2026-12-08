BEGIN;

CREATE TABLE hemma_private.edu_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE hemma_private.edu_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hemma_private.edu_admins FROM PUBLIC, anon, authenticated;

CREATE VIEW hemma_private.edu_accounts AS
  SELECT user_id FROM public.household_members WHERE role IN ('admin', 'adult', 'child')
  UNION
  SELECT user_id FROM hemma_private.edu_members;
REVOKE ALL ON hemma_private.edu_accounts FROM PUBLIC, anon, authenticated;

CREATE FUNCTION hemma_private.edu_progress_for(account uuid)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = ''
AS $$
  WITH activity AS (
    SELECT 'geometry' AS subject, moment AS item, created_at, payload->>'outcome' AS outcome
    FROM hemma_private.edu_geometry_events WHERE user_id = account
    UNION ALL
    SELECT 'algebra', moment, created_at, payload->>'outcome'
    FROM hemma_private.edu_algebra_events WHERE user_id = account
    UNION ALL
    SELECT 'input', section, created_at, payload->>'mode'
    FROM hemma_private.edu_input_events WHERE user_id = account
  ), input_events AS (
    SELECT id, section, payload, created_at,
      max((payload->>'revision')::int) OVER (PARTITION BY section) AS latest_revision
    FROM hemma_private.edu_input_events WHERE user_id = account
  ), latest_quizzes AS (
    SELECT DISTINCT ON (section) section, payload->'answers' AS answers
    FROM input_events WHERE payload->>'mode' IN ('short', 'long')
    ORDER BY section, created_at DESC, id DESC
  ), evidence AS (
    SELECT section, answer->>'moment' AS moment, answer->>'question' AS question,
      bool_or(payload->>'mode' IN ('short', 'long')) AS quizzed,
      count(DISTINCT (created_at AT TIME ZONE 'UTC')::date) FILTER (
        WHERE payload->>'mode' IN ('short', 'long') AND answer->>'correct' = 'true'
      ) AS correct_days
    FROM input_events CROSS JOIN LATERAL jsonb_array_elements(payload->'answers') answer
    WHERE (payload->>'revision')::int = latest_revision
    GROUP BY section, answer->>'moment', answer->>'question'
  ), levels AS (
    SELECT section, moment, CASE
      WHEN count(*) FILTER (WHERE correct_days >= 2) >= 2
        AND count(*) FILTER (WHERE correct_days > 0) >= 3 THEN 'consolidated'
      WHEN count(*) FILTER (WHERE correct_days > 0) >= 3 THEN 'independent'
      WHEN bool_or(quizzed) THEN 'learning'
      ELSE 'introduced' END AS level
    FROM evidence GROUP BY section, moment
  ), knowledge AS (
    SELECT section, jsonb_build_object(
      'consolidated', count(*) FILTER (WHERE level = 'consolidated'),
      'independent', count(*) FILTER (WHERE level = 'independent'),
      'learning', count(*) FILTER (WHERE level = 'learning'),
      'introduced', count(*) FILTER (WHERE level = 'introduced'),
      'moments', jsonb_agg(jsonb_build_object('id', moment, 'level', level) ORDER BY moment)
    ) AS levels FROM levels GROUP BY section
  ), items AS (
    SELECT subject, item, count(*) AS attempts, max(created_at) AS latest,
      count(*) FILTER (WHERE outcome = 'independent') AS independent,
      count(*) FILTER (WHERE outcome = 'supported') AS supported,
      count(*) FILTER (WHERE outcome = 'card') AS cards,
      count(*) FILTER (WHERE outcome IN ('short', 'long')) AS quizzes
    FROM activity GROUP BY subject, item
  )
  SELECT jsonb_build_object(
    'count', coalesce(sum(attempts), 0),
    'latest', max(latest),
    'items', coalesce(jsonb_agg(to_jsonb(items) || jsonb_build_object(
      'knowledge', knowledge.levels,
      'latestQuiz', CASE WHEN latest_quizzes.answers IS NOT NULL THEN jsonb_build_object(
        'correct', (SELECT count(*) FROM jsonb_array_elements(latest_quizzes.answers) answer WHERE answer->>'correct' = 'true'),
        'total', jsonb_array_length(latest_quizzes.answers)
      ) END
    ) ORDER BY subject, item), '[]'::jsonb)
  ) FROM items
  LEFT JOIN knowledge ON items.subject = 'input' AND knowledge.section = items.item
  LEFT JOIN latest_quizzes ON items.subject = 'input' AND latest_quizzes.section = items.item;
$$;

CREATE FUNCTION hemma_private.edu_progress()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT hemma_private.edu_allowed() THEN
    RAISE EXCEPTION 'Access denied' USING ERRCODE = '42501';
  END IF;
  RETURN hemma_private.edu_progress_for(auth.uid()) || jsonb_build_object(
    'admin', EXISTS (SELECT 1 FROM hemma_private.edu_admins WHERE user_id = auth.uid())
  );
END;
$$;

CREATE FUNCTION hemma_private.edu_admin(after_id uuid, account uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT hemma_private.edu_allowed()
    OR NOT EXISTS (SELECT 1 FROM hemma_private.edu_admins WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Access denied' USING ERRCODE = '42501';
  END IF;

  IF account IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM hemma_private.edu_accounts WHERE user_id = account) THEN
      RAISE EXCEPTION 'EDU account unavailable' USING ERRCODE = '22023';
    END IF;
    RETURN hemma_private.edu_progress_for(account);
  END IF;

  RETURN (
    WITH page AS (
      SELECT user_id FROM hemma_private.edu_accounts
      WHERE after_id IS NULL OR user_id > after_id
      ORDER BY user_id LIMIT 26
    ), rows AS (
      SELECT page.user_id, nullif(btrim(profile.display_name), '') AS name,
        totals.count, totals.latest
      FROM (SELECT user_id FROM page ORDER BY user_id LIMIT 25) page
      LEFT JOIN public.profiles profile ON profile.id = page.user_id
      CROSS JOIN LATERAL (
        SELECT sum(count)::bigint AS count, max(latest) AS latest FROM (
          SELECT count(*), max(created_at) AS latest FROM hemma_private.edu_geometry_events WHERE user_id = page.user_id
          UNION ALL
          SELECT count(*), max(created_at) FROM hemma_private.edu_algebra_events WHERE user_id = page.user_id
          UNION ALL
          SELECT count(*), max(created_at) FROM hemma_private.edu_input_events WHERE user_id = page.user_id
        ) sources
      ) totals
    )
    SELECT jsonb_build_object(
      'users', coalesce(jsonb_agg(to_jsonb(rows) ORDER BY user_id), '[]'::jsonb),
      'next', CASE WHEN (SELECT count(*) FROM page) = 26
        THEN (array_agg(user_id ORDER BY user_id DESC))[1] END
    ) FROM rows
  );
END;
$$;

CREATE FUNCTION public.edu_progress()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT hemma_private.edu_progress() $$;

CREATE FUNCTION public.edu_admin(after_id uuid DEFAULT NULL, account uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT hemma_private.edu_admin(after_id, account) $$;

REVOKE ALL ON FUNCTION hemma_private.edu_progress_for(uuid), hemma_private.edu_progress(),
  hemma_private.edu_admin(uuid, uuid), public.edu_progress(), public.edu_admin(uuid, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION hemma_private.edu_progress(), hemma_private.edu_admin(uuid, uuid),
  public.edu_progress(), public.edu_admin(uuid, uuid) TO authenticated;
COMMIT;
