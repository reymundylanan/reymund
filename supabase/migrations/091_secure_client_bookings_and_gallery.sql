-- 091: The database now checks every booking a client makes, not only the
-- booking window in the browser, and only Admin can change the branch gallery.
--
-- 1) Client bookings: before, the only rule was "you book for yourself", so a
--    client calling the API directly could book a past time, outside opening
--    hours, on top of another booking, or mark their own booking "confirmed";
--    and two clients pressing Book at the same moment could both get a slot.
--    Now a client booking:
--      - is always a Pending request with no staff-only fields set,
--      - passes the same slot check Admin moves use (mb_assert_slot: Philippine
--        time, branch open and hours - the whole service must fit, not in the
--        past, the therapist works there that day, not off, not double-booked),
--      - keeps the buffer between a therapist's bookings (Admin settings),
--      - is checked one at a time per therapist and day (no double booking).
--    Front Desk, Admin and the server (no signed-in user) are unchanged.
--
-- 2) Branch gallery: anyone, even signed out, could add or delete gallery
--    rows, and any signed-in client could delete gallery files. Now Admin only.

-- ── 1) Client bookings ──────────────────────────────────────────────
create or replace function public.guard_client_booking()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := coalesce(public.current_user_role()::text, '');
  v_buffer integer;
begin
  if auth.uid() is null or v_role in ('admin', 'front_desk') then
    return new;
  end if;

  -- A client books for themselves, as a request the Front Desk confirms.
  new.client_id := auth.uid();
  new.status := 'pending';
  new.session_status := null;
  new.arrival_time := null;
  new.service_started_at := null;
  new.completed_at := null;
  new.confirmed_at := null;
  new.confirmed_by := null;
  new.checked_in_by := null;
  new.completed_by := null;
  new.additional_charges := 0;
  new.staff_notes := null;
  new.reschedule_count := 0;
  new.original_scheduled_date := null;
  new.original_start_time := null;
  new.walkin_name := null;
  new.walkin_phone := null;

  if new.duration_minutes is null or new.duration_minutes <= 0 or new.duration_minutes > 720 then
    perform mb_reject('INVALID', 'The booking has no valid service duration');
  end if;

  -- One booking at a time per therapist and day: a second client waits here,
  -- then sees the first booking and gets "already booked".
  if new.professional_id is not null then
    perform pg_advisory_xact_lock(hashtextextended(new.professional_id::text || '|' || new.scheduled_date::text, 0));
  end if;

  perform mb_assert_slot(new.branch_id, new.professional_id, new.scheduled_date, new.start_time, new.duration_minutes, null);

  -- The free minutes kept between a therapist's bookings (Admin settings).
  if new.professional_id is not null then
    select coalesce(booking_buffer_minutes, 0) into v_buffer from spa_settings limit 1;
    if coalesce(v_buffer, 0) > 0 and exists (
      select 1 from appointments a
       where a.professional_id = new.professional_id
         and a.scheduled_date = new.scheduled_date
         and a.status::text in ('pending', 'confirmed')
         and (a.session_status is null or a.session_status <> 'no_show')
         and mb_minutes(a.start_time) < mb_minutes(new.start_time) + new.duration_minutes + v_buffer
         and mb_minutes(new.start_time) < mb_minutes(a.start_time) + a.duration_minutes + v_buffer
    ) then
      perform mb_reject('SLOT_TAKEN', 'This professional needs a short break between bookings, please pick another time');
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_client_booking() from public, anon, authenticated;

drop trigger if exists appointments_guard_client_booking on public.appointments;
create trigger appointments_guard_client_booking
  before insert on public.appointments
  for each row execute function public.guard_client_booking();

-- ── 2) Branch gallery: Admin only ───────────────────────────────────
drop policy if exists "Auth insert" on public.branch_gallery;
drop policy if exists "Auth delete" on public.branch_gallery;
drop policy if exists gallery_table_insert on public.branch_gallery;
drop policy if exists gallery_table_delete on public.branch_gallery;

create policy "admin add gallery photos" on public.branch_gallery
  for insert to authenticated
  with check (coalesce(public.current_user_role()::text, '') = 'admin');
create policy "admin delete gallery photos" on public.branch_gallery
  for delete to authenticated
  using (coalesce(public.current_user_role()::text, '') = 'admin');

drop policy if exists gallery_insert on storage.objects;
drop policy if exists gallery_delete on storage.objects;

create policy "admin upload gallery files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'branch-gallery' and coalesce(public.current_user_role()::text, '') = 'admin');
create policy "admin delete gallery files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'branch-gallery' and coalesce(public.current_user_role()::text, '') = 'admin');

-- ── 3) Internal helpers don't need to be callable by signed-out visitors ──
revoke execute on function public.mb_appointment_departments(uuid) from public, anon;
revoke execute on function public.mb_branch_hours(uuid) from public, anon;
grant execute on function public.mb_appointment_departments(uuid) to authenticated, service_role;
grant execute on function public.mb_branch_hours(uuid) to authenticated, service_role;
