ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS free_days integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_days integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS amount_sar numeric,
  ADD COLUMN IF NOT EXISTS contract_id uuid,
  ADD COLUMN IF NOT EXISTS expiry_notified_at timestamptz;

CREATE OR REPLACE FUNCTION public.subscription_from_contract(
  _contract uuid, _office uuid, _starts date, _free integer, _paid integer, _amount numeric, _plan uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE o public.office_profiles; sid uuid; total integer;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF _free IS NULL OR _paid IS NULL OR _free < 0 OR _paid < 0 THEN RAISE EXCEPTION 'Invalid days'; END IF;
  total := _free + _paid;
  IF total < 1 OR total > 3650 THEN RAISE EXCEPTION 'Invalid days'; END IF;
  IF _amount IS NOT NULL AND _amount < 0 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF _paid > 0 AND _amount IS NULL THEN RAISE EXCEPTION 'Amount required'; END IF;
  SELECT * INTO o FROM public.office_profiles WHERE user_id = _office;
  IF NOT FOUND THEN RAISE EXCEPTION 'Office not found'; END IF;
  INSERT INTO public.subscriptions(office_user_id, office_name, plan_id, source, starts_at, ends_at, free_days, paid_days, amount_sar, contract_id, lifecycle)
  VALUES (_office, o.name, _plan, CASE WHEN _paid = 0 THEN 'trial' ELSE 'contract' END,
          coalesce(_starts, current_date)::timestamptz,
          (coalesce(_starts, current_date) + total)::timestamptz - interval '1 second',
          _free, _paid, CASE WHEN _paid = 0 THEN coalesce(_amount, 0) ELSE _amount END, _contract, 'active')
  RETURNING id INTO sid;
  IF _contract IS NOT NULL THEN UPDATE public.contract_requests SET status = 'contracted' WHERE id = _contract; END IF;
  PERFORM public.notify(_office, 'subscription', 'تم تفعيل اشتراكك في صفقة',
    total || ' يوم' || CASE WHEN _free > 0 THEN ' (منها ' || _free || ' مجانية)' ELSE '' END, '/office/home');
  RETURN sid;
END $$;
REVOKE ALL ON FUNCTION public.subscription_from_contract(uuid, uuid, date, integer, integer, numeric, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.subscription_from_contract(uuid, uuid, date, integer, integer, numeric, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.subscription_reset_expiry_alert()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.ends_at > OLD.ends_at OR (NEW.lifecycle = 'active' AND OLD.lifecycle <> 'active') THEN NEW.expiry_notified_at := NULL; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS subscription_reset_expiry_alert ON public.subscriptions;
CREATE TRIGGER subscription_reset_expiry_alert BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.subscription_reset_expiry_alert();

CREATE OR REPLACE FUNCTION public.notify_subscription_expiries()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE s record; n integer := 0;
BEGIN
  FOR s IN
    SELECT x.id, x.office_name FROM public.subscriptions x
    WHERE x.lifecycle = 'active' AND x.ends_at <= now() AND x.expiry_notified_at IS NULL
      AND x.ends_at > now() - interval '60 days'
      AND NOT EXISTS (SELECT 1 FROM public.subscriptions y WHERE y.office_user_id = x.office_user_id AND y.id <> x.id AND y.lifecycle = 'active' AND y.ends_at > now())
    LIMIT 50
  LOOP
    PERFORM public.notify_admins('subscription', 'مكتب لم يجدد اشتراكه', s.office_name || ' • انتهت مدته ولم يُجدَّد', '/admin/billing');
    UPDATE public.subscriptions SET expiry_notified_at = now() WHERE id = s.id;
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.notify_subscription_expiries() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notify_subscription_expiries() TO service_role;