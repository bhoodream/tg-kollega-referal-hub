-- 0011 · Drop CV file storage
-- CVs are kept as external URLs only (`tr_profiles.cv_url`). Uploaded blobs,
-- the per-day upload log, and temporary share links are not stored. Applied
-- files 0002/0006 stay checksummed; this migration removes the tables they
-- created, plus tr_profiles.cv_file.

alter table if exists tr_profiles drop column if exists cv_file;

drop table if exists tr_cv_share_links;
drop table if exists tr_cv_uploads;
drop table if exists tr_files;
