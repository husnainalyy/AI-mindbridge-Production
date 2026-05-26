-- Create one fresh "current" demo session for Husnain Ali
-- Run in Supabase SQL Editor

DO $$
DECLARE
  v_user_id UUID;
  v_session_id UUID := gen_random_uuid();
  v_now TIMESTAMPTZ := NOW();
BEGIN
  SELECT id
  INTO v_user_id
  FROM auth.users
  WHERE email = 'husnainalyyy@gmail.com'
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found: husnainalyyy@gmail.com';
  END IF;

  -- 1) Create a live/open session
  INSERT INTO sessions (
    id,
    created_at,
    user_id,
    title,
    model_used,
    entry_distress,
    exit_distress,
    relief_delta,
    total_messages,
    completed
  )
  VALUES (
    v_session_id,
    v_now,
    v_user_id,
    'Live judge demo session',
    'gpt-4o',
    7.0,
    5.0,
    2.0,
    3,
    FALSE
  );

  -- 2) Intake row (so dashboard check-in charts update)
  INSERT INTO user_intake_logs (
    session_id,
    mood,
    energy_level,
    sleep_hours,
    stressors,
    preferred_support,
    notes,
    created_at
  )
  VALUES (
    v_session_id,
    'stressed',
    3,
    5.5,
    '["work","sleep"]'::jsonb,
    'movement',
    'Demo check-in for judge flow',
    v_now
  );

  -- 3) Chat logs showing mirror -> guide -> tool progression
  INSERT INTO chat_logs (
    session_id,
    message_index,
    user_message,
    bot_response,
    mode,
    model_used,
    latency_ms,
    distress_score,
    sentiment_shift,
    exercise_triggered,
    flagged,
    flag_reason,
    created_at
  )
  VALUES
    (
      v_session_id,
      0,
      'I feel anxious and my chest feels tight.',
      'That sounds really heavy right now. Thank you for sharing it. Let us slow it down together.',
      'mirror',
      'gpt-4o',
      1200,
      7.0,
      NULL,
      NULL,
      FALSE,
      NULL,
      v_now
    ),
    (
      v_session_id,
      1,
      'It gets worse at night when I think about deadlines.',
      'That pattern makes sense. Can we identify one small trigger and one small action for tonight?',
      'guide',
      'gpt-4o',
      1350,
      6.0,
      -1.0,
      NULL,
      FALSE,
      NULL,
      v_now + INTERVAL '20 seconds'
    ),
    (
      v_session_id,
      2,
      'What can I do right now in one minute?',
      'Do 10 jumping jacks, then 4 slow breaths. This can discharge stress quickly.',
      'tool',
      'gpt-4o',
      1450,
      5.0,
      -1.0,
      'jumping_jacks',
      FALSE,
      NULL,
      v_now + INTERVAL '40 seconds'
    );

  -- 4) Exercise log (visible for action outcomes)
  INSERT INTO exercise_logs (
    session_id,
    exercise_type,
    reps_completed,
    duration_seconds,
    before_rating,
    after_rating,
    created_at
  )
  VALUES (
    v_session_id,
    'jumping_jacks',
    10,
    60,
    7,
    5,
    v_now + INTERVAL '50 seconds'
  );

  RAISE NOTICE 'Created session % for user %', v_session_id, v_user_id;
END $$;

