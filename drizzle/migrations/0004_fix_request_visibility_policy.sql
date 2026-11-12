drop policy "requests visible to owner, matching offices, offering offices, staff" on public.market_requests;
create policy "requests visible to owner, matching offices, offering offices, staff" on public.market_requests for select to authenticated using (
  client_id = auth.uid() or public.is_staff(auth.uid()) or public.office_can_receive(auth.uid(), market_requests.id)
  or exists (select 1 from public.market_offers f where f.request_id = market_requests.id and f.office_id = auth.uid())
);