DROP POLICY IF EXISTS "participants read linked attachments" ON storage.objects;
CREATE POLICY "participants read linked attachments" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'attachments'
  AND (select auth.uid()) IS NOT NULL
  AND (
    owner_id = (select auth.uid()::text)
    OR EXISTS (
      SELECT 1 FROM public.market_requests r
      WHERE (r.data -> 'attachments') ? objects.name
        AND r.client_id::text = objects.owner_id
        AND (r.client_id = (select auth.uid()) OR public.office_can_receive((select auth.uid()), r.id))
    )
    OR EXISTS (
      SELECT 1 FROM public.market_messages m
      WHERE m.attachments ? objects.name
        AND m.sender_id::text = objects.owner_id
        AND ((select auth.uid()) = m.client_id OR (select auth.uid()) = m.sender_id OR (select auth.uid())::text = m.office_id::text)
    )
  )
);