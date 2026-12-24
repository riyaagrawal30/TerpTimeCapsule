-- Step 7 (PRD.md, "Theeksha: data and privacy"): settings, "blocked people". Owner: Theeksha.
-- Lets someone see who they blocked and unblock them. Unblocking does not bring back a
-- friendship; they would need to send a new friend request.

-- getBlockedPeople(): people the signed-in person has blocked (not people who blocked them).
create function public.get_blocked_people() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'userId', b.blocked_id,
             'displayName', coalesce(p.display_name, 'Deleted account'),
             'blockedAt', b.created_at
           ) order by b.created_at desc)
    from public.blocks b
    left join public.profiles p on p.id = b.blocked_id
    where b.blocker_id = v_uid
  ), '[]'::jsonb);
end;
$$;

-- unblockUser(id)
create function public.unblock_user(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  delete from public.blocks where blocker_id = v_uid and blocked_id = p_user;
  if not found then
    raise exception 'That person is not blocked.' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.get_blocked_people() from public, anon;
revoke execute on function public.unblock_user(uuid) from public, anon;
grant execute on function public.get_blocked_people() to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;
