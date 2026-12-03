CREATE OR REPLACE FUNCTION public.market_users_blocked(_first uuid, _second uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _first IS NOT NULL AND _second IS NOT NULL
    AND (auth.uid() = _first OR auth.uid() = _second OR public.is_staff(auth.uid()) OR auth.role() = 'service_role')
    AND EXISTS (
      SELECT 1 FROM public.user_blocks
      WHERE (blocker_id = _first AND blocked_id = _second)
         OR (blocker_id = _second AND blocked_id = _first)
    );
$$;
REVOKE EXECUTE ON FUNCTION public.market_users_blocked(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.market_users_blocked(uuid, uuid) TO authenticated, service_role;