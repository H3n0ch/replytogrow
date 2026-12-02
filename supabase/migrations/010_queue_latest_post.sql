-- ---------------------------------------------------------------------------------------------------
-- Reply queue: only each member's latest post. Older posts drop out as soon as a member shares a new one,
-- so the queue never fills up with one founder's history.
-- ---------------------------------------------------------------------------------------------------
create or replace function reply_queue(p_member uuid)
returns table (share_id uuid, post_url text, x_post_id text, note text, created_at timestamptz,
               handle text, name text, avatar_url text, reply_count int, from_network boolean)
language sql stable security definer set search_path = public as $$
  with me as (select niches from members where id = p_member and paid and status = 'active'),
  net as (select network_ids(p_member) as match_id),
  latest as (
    select distinct on (p.member_id) p.*
    from posts p
    where not p.hidden
    order by p.member_id, p.created_at desc
  )
  select s.id, s.url, s.x_post_id, s.note, s.created_at, m.handle, coalesce(m.display_name, m.name), m.avatar_url,
         s.reply_count, s.member_id in (select match_id from net)
  from latest s
  join members m on m.id = s.member_id
  where exists (select 1 from me)
    and m.paid and m.status = 'active'
    and s.member_id <> p_member
    and s.created_at > now() - interval '7 days'
    and not exists (select 1 from replies r
                    where r.member_id = p_member and r.target_post_id = s.id and r.status = 'approved')
  order by s.reply_count asc,
           (s.member_id in (select match_id from net) or m.niches && (select niches from me)) desc,
           s.created_at asc
  limit 20;
$$;

revoke execute on function reply_queue(uuid) from public, anon, authenticated;
grant execute on function reply_queue(uuid) to service_role;
