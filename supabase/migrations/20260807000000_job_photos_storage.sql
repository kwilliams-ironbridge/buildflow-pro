-- Storage bucket for job photos, path-scoped by business_id for tenant isolation.
-- Path convention: job-photos/{business_id}/{job_id}/{filename}

insert into storage.buckets (id, name, public)
values ('job-photos', 'job-photos', true)
on conflict (id) do nothing;

create policy "tenant isolation insert" on storage.objects
  for insert
  with check (
    bucket_id = 'job-photos'
    and (storage.foldername(name))[1] = (select business_id::text from profiles where id = auth.uid())
  );

create policy "tenant isolation update" on storage.objects
  for update
  using (
    bucket_id = 'job-photos'
    and (storage.foldername(name))[1] = (select business_id::text from profiles where id = auth.uid())
  );

create policy "tenant isolation delete" on storage.objects
  for delete
  using (
    bucket_id = 'job-photos'
    and (storage.foldername(name))[1] = (select business_id::text from profiles where id = auth.uid())
  );

create policy "public read" on storage.objects
  for select
  using (bucket_id = 'job-photos');
