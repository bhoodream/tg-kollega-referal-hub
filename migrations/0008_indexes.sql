-- 0008 · Secondary indexes
-- Schema: single-column lookup indexes plus the composite indexes used by
-- quota, dedup and listings. Unique indexes already live on the 0001–0007 constraints.
--
-- Unique indexes (public_id, telegram_id, feedback request+side, token_hash,
-- external_id, dictionary name) are created with their constraints in 0001-0007.

-- Request lookups: a candidate's own requests and per-status listings.
create index if not exists tr_referral_requests_candidate on tr_referral_requests (candidate);
create index if not exists tr_referral_requests_status on tr_referral_requests (status);
create index if not exists tr_referral_requests_candidate_status on tr_referral_requests (candidate, status);
-- Requests of one opportunity (referrer inbox).
create index if not exists tr_referral_requests_opportunity on tr_referral_requests (opportunity);

-- Opportunity lookups: by owner, by status, by dictionary filters.
create index if not exists tr_opportunities_referrer on tr_opportunities (referrer);
create index if not exists tr_opportunities_status on tr_opportunities (status);
create index if not exists tr_opportunities_company on tr_opportunities (company);
create index if not exists tr_opportunities_role on tr_opportunities (role);
create index if not exists tr_opportunities_grade on tr_opportunities (grade);
create index if not exists tr_opportunities_referrer_status on tr_opportunities (referrer, status);
create index if not exists tr_opportunities_company_role_grade on tr_opportunities (company, role, grade);

-- Feedback lookups: per request and per side.
create index if not exists tr_referral_feedback_request on tr_referral_feedback (request);
create index if not exists tr_referral_feedback_author_side on tr_referral_feedback (author_side);
create index if not exists tr_referral_feedback_author on tr_referral_feedback (author);

-- Profile lookups by dictionary filters and catalog badges.
create index if not exists tr_profiles_search_status on tr_profiles (search_status);

-- Junction tables are keyed (parent, skill); the reverse direction needs its own index.
create index if not exists tr_profiles_tr_skills_skill on tr_profiles_tr_skills (tr_skills_id);
create index if not exists tr_opportunities_tr_skills_skill on tr_opportunities_tr_skills (tr_skills_id);

-- CV quota window and share-link expiry sweep.
create index if not exists tr_cv_uploads_member_date_created on tr_cv_uploads (member, date_created);
create index if not exists tr_cv_share_links_expires_at on tr_cv_share_links (expires_at);
create index if not exists tr_cv_share_links_member on tr_cv_share_links (member);

-- Donation aggregates: per member per month, per status per month.
create index if not exists tr_support_donations_member_date_created on tr_support_donations (member, date_created);
create index if not exists tr_support_donations_status_date_created on tr_support_donations (status, date_created);
