-- THYC-182 / THYC-114 production reconciliation — READ-ONLY queries only.
-- Run on the production replica/read-only session chosen by Theo with owner approval.
-- Do NOT run UPDATE/DELETE/INSERT here. Do not paste raw emails/names into PRs.
-- Schema: users.applicant_role, users.role_version, users.role_selected,
-- users.role_staff_override, registration_profiles.church_id, churchs.name,
-- registration_groups.leader_id / dissolved_at / status.

-- Q1) Summary counts.
SELECT
  (SELECT count(*) FROM users WHERE applicant_role = 'YL') AS yl_accounts,
  (SELECT count(*) FROM users u WHERE u.applicant_role = 'YL' AND NOT EXISTS (
     SELECT 1 FROM registration_groups g
     WHERE g.leader_id = u.id AND g.dissolved_at IS NULL
   )) AS yl_without_active_group,
  (SELECT count(*) FROM registration_groups g JOIN users u ON u.id = g.leader_id
   WHERE g.dissolved_at IS NULL AND u.applicant_role <> 'YL') AS active_groups_with_non_yl_leader,
  (SELECT count(*) FROM registration_groups g JOIN users u ON u.id = g.leader_id
   JOIN registration_profiles p ON p.user_id = u.id
   LEFT JOIN churchs c ON c.id = p.church_id
   WHERE g.dissolved_at IS NULL
     AND (p.church_id IS DISTINCT FROM g.church_id OR c.name = 'อื่นๆ')) AS active_groups_with_leader_church_mismatch;

-- Q2) THYC-182 affected accounts: YL role but no active group they lead.
-- Mostly accounts moved into another group as a member, or whose sole-leader
-- source group was dissolved by the THYC-181 church-correction flow.
SELECT u.id,
       u.applicant_role,
       u.role_version,
       u.role_selected,
       u.role_staff_override,
       p.church_id,
       c.name AS profile_church_name,
       m.group_id AS current_group_id,
       cg.name AS current_group_church_name,
       cg.dissolved_at AS current_group_dissolved_at
FROM users u
LEFT JOIN registration_profiles p ON p.user_id = u.id
LEFT JOIN churchs c ON c.id = p.church_id
LEFT JOIN registration_group_members m ON m.user_id = u.id
LEFT JOIN registration_groups cg ON cg.id = m.group_id
WHERE u.applicant_role = 'YL'
  AND NOT EXISTS (
    SELECT 1 FROM registration_groups g
    WHERE g.leader_id = u.id AND g.dissolved_at IS NULL
  )
ORDER BY u.id;

-- Q3) THYC-114 affected rows: active group still points at a leader who is
-- not an active YL (role changed to member, or missing canonical church).
SELECT g.id AS group_id,
       g.status,
       g.version,
       g.leader_id,
       u.applicant_role,
       p.church_id AS leader_church_id,
       g.church_id AS group_church_id,
       gc.name AS group_church_name,
       g.created_at,
       (SELECT count(*) FROM registration_group_members mm WHERE mm.group_id = g.id) AS member_count,
       (SELECT count(*) FROM registration_group_members mm
        JOIN users mu ON mu.id = mm.user_id
        JOIN registration_profiles mp ON mp.user_id = mm.user_id
        LEFT JOIN churchs mc ON mc.id = mp.church_id
        LEFT JOIN registration_applications ma ON ma.user_id = mm.user_id
        WHERE mm.group_id = g.id
          AND mm.user_id <> g.leader_id
          AND mp.completed_at IS NOT NULL
          AND mc.name <> 'อื่นๆ'
          AND coalesce(ma.status, 'Draft') <> 'Approved') AS eligible_replacement_candidates
FROM registration_groups g
JOIN users u ON u.id = g.leader_id
LEFT JOIN registration_profiles p ON p.user_id = u.id
LEFT JOIN churchs gc ON gc.id = g.church_id
WHERE g.dissolved_at IS NULL
  AND (u.applicant_role <> 'YL' OR p.church_id IS DISTINCT FROM g.church_id)
ORDER BY g.created_at, g.id;

-- Q4) Owner-reported case lookup — replace :group_name with a bound parameter
-- (for example 'ไมตรีจิตหลังสวน'); read-only, no wildcard interpolation.
-- Shows the current leader/role, member roles and any stale YL member.
SELECT g.id AS group_id,
       g.status,
       g.version,
       g.leader_id,
       lu.applicant_role AS leader_role,
       p.church_id AS group_church_id,
       (SELECT count(*) FROM registration_group_members m WHERE m.group_id = g.id) AS member_count,
       jsonb_agg(jsonb_build_object(
         'userId', m.user_id,
         'role', mu.applicant_role,
         'roleVersion', mu.role_version,
         'leadsActiveGroup', EXISTS (
            SELECT 1 FROM registration_groups lg
            WHERE lg.leader_id = m.user_id AND lg.dissolved_at IS NULL
         )
       ) ORDER BY m.joined_at) AS members
FROM registration_groups g
JOIN churchs gc ON gc.id = g.church_id
JOIN users lu ON lu.id = g.leader_id
LEFT JOIN registration_profiles p ON p.user_id = lu.id
JOIN registration_group_members m ON m.group_id = g.id
JOIN users mu ON mu.id = m.user_id
WHERE g.dissolved_at IS NULL
  AND gc.name = :group_name
GROUP BY g.id, g.status, g.version, g.leader_id, lu.applicant_role, p.church_id;

-- Q5) Historical dissolved groups whose retained leader_id is still YL in
-- users (history keeps leader_id by design; role is the actionable part).
SELECT g.id AS dissolved_group_id,
       g.leader_id,
       u.applicant_role,
       u.role_version,
       g.dissolved_at,
       g.dissolved_reason
FROM registration_groups g
JOIN users u ON u.id = g.leader_id
WHERE g.dissolved_at IS NOT NULL
  AND u.applicant_role = 'YL'
  AND NOT EXISTS (
    SELECT 1 FROM registration_groups ag
    WHERE ag.leader_id = u.id AND ag.dissolved_at IS NULL
  )
ORDER BY g.dissolved_at, g.id;
