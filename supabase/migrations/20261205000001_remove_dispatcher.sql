-- The admin does the dispatching: there is no dispatcher role any more. Fails (foreign key)
-- if an account still has it, so no account is moved to another role silently.
delete from public.roles where key = 'dispatcher';
