-- 아침 시장 노트 초기 스키마
-- 모든 사용자 데이터는 user_id 로 나뉜다. 지금은 로그인 없이 서버가 service role 키로 DEFAULT_USER_ID 한 명의 데이터만 다룬다.
-- 나중에 Supabase Auth 를 붙이면 profiles.id = auth.users.id 로 쓰고, 아래 RLS 정책이 그대로 사용자별 접근을 막아 준다.

create extension if not exists "pgcrypto";

create table if not exists profiles (
  id uuid primary key,
  display_name text,
  created_at timestamptz not null default now()
);

-- 설정: 브리핑 시간, 알림, 추적 섹터
create table if not exists settings (
  user_id uuid primary key references profiles(id) on delete cascade,
  display_name text,
  brief_times jsonb not null default '{"0730":"07:30","0910":"09:10","1200":"12:00","1700":"17:00"}',
  push_enabled boolean not null default false,
  kakao_enabled boolean not null default false,
  tracked_sectors text[] not null default array['ai','semi','beauty','finance','ship','defense'],
  onboarded boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint tracked_sectors_max7 check (cardinality(tracked_sectors) <= 7),
  constraint no_bio check (not ('bio' = any(tracked_sectors)))
);

-- 관심 종목
create table if not exists watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  code text not null,
  created_at timestamptz not null default now(),
  unique (user_id, code)
);

-- 사용자가 직접 추가한 일정 (기본 일정은 코드의 lib/sample-data.ts 에 있음)
create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  series_key text not null,
  title text not null,
  kind text not null check (kind in ('indicator','industry','market')),
  country text not null,
  event_date date not null,
  end_date date,
  time_kst text,
  date_status text not null default 'unconfirmed' check (date_status in ('confirmed','unconfirmed')),
  date_note text,
  sectors text[] not null default '{}',
  why text,
  prepare text,
  source_url text,
  created_at timestamptz not null default now()
);
create index if not exists calendar_events_user_date on calendar_events(user_id, event_date);

-- 캘린더 기록: 일정이 지난 뒤 실제 시장 반응 (17:00 회고 때 자동 저장)
create table if not exists calendar_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  event_id text not null,
  series_key text not null,
  event_title text not null,
  event_date date not null,
  result text,
  kospi_pct numeric(6,2) not null,
  nasdaq_pct numeric(6,2),
  sector_moves jsonb not null default '[]',
  stock_moves jsonb not null default '[]',
  memo text,
  created_at timestamptz not null default now(),
  unique (user_id, event_id, event_date)
);
create index if not exists calendar_records_series on calendar_records(user_id, series_key, event_date);

-- 한 줄 투자 일기
create table if not exists diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  entry_date date not null,
  body text not null,
  created_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

-- 목표
create table if not exists goals (
  user_id uuid primary key references profiles(id) on delete cascade,
  started_on date not null,
  initial_principal bigint not null,
  milestones bigint[] not null default array[100000,500000,1000000,3000000]
);

-- 매달 추가 입금 (금액은 매달 달라도 됨)
create table if not exists deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  month date not null,
  amount bigint not null,
  created_at timestamptz not null default now()
);

-- 수익 기록 (하루 단위로 쌓고 월로 합산)
create table if not exists profit_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  month date not null,
  record_date date not null,
  amount bigint not null,
  created_at timestamptz not null default now()
);

-- 생성된 브리핑 (알림·기록용)
create table if not exists briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  brief_date date not null,
  slot text not null check (slot in ('0730','0910','1200','1700')),
  headline text not null,
  created_at timestamptz not null default now(),
  unique (user_id, brief_date, slot)
);

-- 웹 푸시 구독
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  endpoint text not null unique,
  keys jsonb not null,
  created_at timestamptz not null default now()
);

-- 카카오 토큰 ('나에게 보내기')
create table if not exists kakao_tokens (
  user_id uuid primary key references profiles(id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at bigint not null
);

-- 외부 API 토큰 캐시 (KIS 접근 토큰은 24시간 유효, 발급은 1분에 1번만 가능)
create table if not exists api_tokens (
  provider text primary key,
  token text not null,
  expires_at bigint not null
);

-- 분기별 섹터 수익률 (섹터 교체 후보 계산용)
create table if not exists sector_quarter_returns (
  sector_id text not null,
  quarter text not null,
  sector_pct numeric(6,2) not null,
  kospi_pct numeric(6,2) not null,
  primary key (sector_id, quarter)
);

-- RLS: 로그인을 붙이면 자기 행만 보이게. service role 은 RLS 를 우회한다.
alter table profiles enable row level security;
alter table settings enable row level security;
alter table watchlist enable row level security;
alter table calendar_events enable row level security;
alter table calendar_records enable row level security;
alter table diary_entries enable row level security;
alter table goals enable row level security;
alter table deposits enable row level security;
alter table profit_records enable row level security;
alter table briefs enable row level security;
alter table push_subscriptions enable row level security;
alter table kakao_tokens enable row level security;
alter table api_tokens enable row level security;
alter table sector_quarter_returns enable row level security;

create policy "own profile" on profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own settings" on settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own watchlist" on watchlist for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own events" on calendar_events for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own records" on calendar_records for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own diary" on diary_entries for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own goals" on goals for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own deposits" on deposits for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own profits" on profit_records for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own briefs" on briefs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own push" on push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own kakao" on kakao_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "read sector returns" on sector_quarter_returns for select using (true);
-- api_tokens 는 정책 없음 = 서버(service role)만 접근

-- 혼자 쓰는 단계의 기본 사용자
insert into profiles (id, display_name) values ('00000000-0000-0000-0000-000000000001', '루시') on conflict do nothing;
