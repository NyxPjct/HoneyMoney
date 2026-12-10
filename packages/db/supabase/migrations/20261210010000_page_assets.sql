-- HoneyMoney — images on sales pages (e.g. the creator's photo). Public bucket: published pages
-- show them without a session. Nobody writes through the Storage API with a user token: the web
-- server re-encodes every upload (WebP, no metadata) and stores it with the service role under
-- <user id>/<random>.webp. Size and type limits are enforced by the bucket as well.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('page-assets', 'page-assets', true, 1048576, array['image/webp'])
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;
  end if;
end;
$$;
