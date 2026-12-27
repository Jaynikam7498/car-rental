create extension if not exists btree_gist; create extension if not exists pg_cron;
create table admins(id uuid primary key references auth.users);
create function is_admin() returns boolean language sql security definer set search_path=public as 'select exists(select 1 from admins where id=auth.uid())';
create table settings(id int primary key default 1 check(id=1), name text default 'SELF-DRIVE RENTAL AMRAVATI', phone text default '9730934112', whatsapp text default '9730934112', upi text default '', qr text, advance int default 500, cash int default 10000, retention int default 30 check(retention in(10,30)), policy text default 'Cancellation and refund: contact the owner before paying.');
insert into settings default values;
create table cars(id serial primary key, name text not null, r5 int not null, r12 int not null, r24 int not null, photo text, available boolean default true);
create sequence bk;
create table bookings(id uuid primary key default gen_random_uuid(), code text unique, created_at timestamptz default now(), car_id int references cars, name text, mobile text, whatsapp text, address text, pickup_at timestamptz, return_at timestamptz, hours int, deposit text check(deposit in('bike','cash')), cash int, bike_no text, bike_model text, bike_owner text, deposit_status text default 'Not received', rent int, advance int, utr text, shot text, license text, payment text default 'Not submitted', status text default 'New Request' check(status in('New Request','Payment Pending','Payment Verified','Confirmed','Vehicle Handed Over','Completed','Cancelled','Rejected')), terms_at timestamptz default now(), closed_at timestamptz, purged boolean default false,
 check(return_at>pickup_at), exclude using gist(car_id with =, tstzrange(pickup_at,return_at) with &&) where (status not in('Completed','Cancelled','Rejected')));
create function closed() returns trigger language plpgsql as $$begin if new.status in('Completed','Cancelled','Rejected') then new.closed_at=coalesce(old.closed_at,now()); else new.closed_at=null; end if; return new; end$$;
create trigger t before update on bookings for each row execute function closed();
alter table admins enable row level security; alter table settings enable row level security; alter table cars enable row level security; alter table bookings enable row level security;
create policy a on settings for select using(true); create policy b on settings for update using(is_admin());
create policy c on cars for select using(true); create policy d on cars for all using(is_admin()) with check(is_admin());
create policy e on bookings for all using(is_admin()) with check(is_admin());
create function create_booking(p json) returns json language plpgsql security definer set search_path=public as $$
declare c cars; s settings; h int:=(p->>'hours')::int; t timestamptz:=(p->>'pickup')::timestamptz; b bookings;
begin
 select * into s from settings; select * into c from cars where id=(p->>'car_id')::int and available;
 if c.id is null or t<now() or not (h in(5,12,24) or (h%24=0 and h between 48 and 2160)) then raise exception 'Check the car, pickup time and duration'; end if;
 insert into bookings(code,car_id,name,mobile,whatsapp,address,pickup_at,return_at,hours,deposit,cash,bike_no,bike_model,bike_owner,rent,advance,license)
 values('SRA-'||to_char(now(),'YYYY')||'-'||lpad(nextval('bk')::text,4,'0'),c.id,p->>'name',p->>'mobile',p->>'whatsapp',p->>'address',t,t+make_interval(hours=>h),h,p->>'deposit',s.cash,p->>'bike_no',p->>'bike_model',p->>'bike_owner',case h when 5 then c.r5 when 12 then c.r12 else c.r24*h/24 end,s.advance,p->>'license') returning * into b;
 return json_build_object('id',b.id,'code',b.code,'pickup_at',b.pickup_at,'return_at',b.return_at);
end$$;
create function submit_payment(bid uuid,u text,path text) returns void language plpgsql security definer set search_path=public as $$begin
 update bookings set utr=u,shot=path,payment='Pending Verification',status='Payment Pending' where id=bid and status='New Request';
 if not found then raise exception 'Booking cannot accept payment'; end if; end$$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('media','media',true,5242880,'{image/*}'),('private','private',false,5242880,'{image/*,application/pdf}');
create policy m on storage.objects for all using(bucket_id in('media','private') and is_admin()) with check(bucket_id in('media','private') and is_admin());
create policy n on storage.objects for insert to anon with check(bucket_id='private');
select cron.schedule('purge','0 21 * * *',$$update bookings set name='Deleted',mobile='',whatsapp='',address=null,bike_no=null,bike_model=null,bike_owner=null,purged=true where not purged and closed_at < now()-make_interval(days=>(select retention from settings))$$);
