-- BookStore Supabase Schema & Seed Data
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)

-- ── Tables ──────────────────────────────────────────────────────────────────

create table if not exists public.books (
    id text primary key,
    title text not null,
    author text not null,
    price numeric(10, 2) not null check (price >= 0),
    rating numeric(3, 2) not null default 4.5 check (rating >= 0 and rating <= 5),
    cover text not null,
    genre text not null,
    description text not null,
    created_at timestamptz not null default now()
);

create index if not exists books_genre_idx on public.books (genre);

create table if not exists public.favorites (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
    book_id text not null references public.books (id) on delete cascade,
    created_at timestamptz not null default now(),
    unique (user_id, book_id)
);

create index if not exists favorites_user_id_idx on public.favorites (user_id);

create table if not exists public.orders (
    id text primary key default ('ORD-' || upper(substr(md5(gen_random_uuid()::text), 1, 6))),
    user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
    subtotal numeric(10, 2) not null check (subtotal >= 0),
    shipping_cost numeric(10, 2) not null check (shipping_cost >= 0),
    tax numeric(10, 2) not null check (tax >= 0),
    total numeric(10, 2) not null check (total >= 0),
    shipping_name text not null,
    shipping_email text not null,
    shipping_phone text not null,
    shipping_address text not null,
    shipping_city text not null,
    shipping_zip text not null,
    status text not null default 'confirmed',
    created_at timestamptz not null default now()
);

create index if not exists orders_user_id_idx on public.orders (user_id);

create table if not exists public.order_items (
    id uuid primary key default gen_random_uuid(),
    order_id text not null references public.orders (id) on delete cascade,
    user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
    book_id text not null references public.books (id) on delete restrict,
    quantity integer not null check (quantity > 0),
    unit_price numeric(10, 2) not null check (unit_price >= 0)
);

create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_user_id_idx on public.order_items (user_id);

-- ── Grants ──────────────────────────────────────────────────────────────────

grant usage on schema public to anon, authenticated;
grant select on public.books to anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert on public.orders to authenticated;
grant select, insert on public.order_items to authenticated;

-- ── Row Level Security (RLS) ────────────────────────────────────────────────

alter table public.books enable row level security;
alter table public.favorites enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Books are publicly readable" on public.books;
create policy "Books are publicly readable"
    on public.books for select
    to anon, authenticated
    using (true);

drop policy if exists "Users can view own favorites" on public.favorites;
create policy "Users can view own favorites"
    on public.favorites for select
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can add own favorites" on public.favorites;
create policy "Users can add own favorites"
    on public.favorites for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can remove own favorites" on public.favorites;
create policy "Users can remove own favorites"
    on public.favorites for delete
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can view own orders" on public.orders;
create policy "Users can view own orders"
    on public.orders for select
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can create own orders" on public.orders;
create policy "Users can create own orders"
    on public.orders for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can view own order items" on public.order_items;
create policy "Users can view own order items"
    on public.order_items for select
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can create own order items" on public.order_items;
create policy "Users can create own order items"
    on public.order_items for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

-- ── Cart Items, Reviews & Profiles ──────────────────────────────────────────

create table if not exists public.cart_items (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
    book_id text not null references public.books (id) on delete cascade,
    quantity integer not null default 1 check (quantity > 0),
    created_at timestamptz not null default now(),
    unique (user_id, book_id)
);

create index if not exists cart_items_user_id_idx on public.cart_items (user_id);

create table if not exists public.reviews (
    id uuid primary key default gen_random_uuid(),
    book_id text not null references public.books (id) on delete cascade,
    user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
    author_name text not null,
    rating integer not null check (rating >= 1 and rating <= 5),
    comment text not null,
    created_at timestamptz not null default now(),
    unique (user_id, book_id)
);

create index if not exists reviews_book_id_idx on public.reviews (book_id);

create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
    full_name text not null default '',
    email text not null default '',
    phone text not null default '',
    address text not null default '',
    city text not null default '',
    zip text not null default '',
    updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.cart_items to authenticated;
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant select, insert, update on public.profiles to authenticated;

alter table public.cart_items enable row level security;
alter table public.reviews enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "Users can view own cart items" on public.cart_items;
create policy "Users can view own cart items"
    on public.cart_items for select
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own cart items" on public.cart_items;
create policy "Users can insert own cart items"
    on public.cart_items for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own cart items" on public.cart_items;
create policy "Users can update own cart items"
    on public.cart_items for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own cart items" on public.cart_items;
create policy "Users can delete own cart items"
    on public.cart_items for delete
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Reviews are publicly readable" on public.reviews;
create policy "Reviews are publicly readable"
    on public.reviews for select
    to anon, authenticated
    using (true);

drop policy if exists "Users can create own reviews" on public.reviews;
create policy "Users can create own reviews"
    on public.reviews for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own reviews" on public.reviews;
create policy "Users can update own reviews"
    on public.reviews for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own reviews" on public.reviews;
create policy "Users can delete own reviews"
    on public.reviews for delete
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
    on public.profiles for select
    to authenticated
    using ((select auth.uid()) = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
    on public.profiles for insert
    to authenticated
    with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
    on public.profiles for update
    to authenticated
    using ((select auth.uid()) = id)
    with check ((select auth.uid()) = id);

-- ── Seed Books ──────────────────────────────────────────────────────────────

insert into public.books (id, title, author, price, rating, cover, genre, description) values
    ('1', 'The Midnight Library', 'Matt Haig', 14.99, 4.5, 'https://covers.openlibrary.org/b/id/10523443-L.jpg', 'Fiction', 'Between life and death there is a library, and within that library, the shelves go on forever. Every book provides a chance to try another life you could have lived.'),
    ('2', 'Klara and the Sun', 'Kazuo Ishiguro', 16.50, 4.2, 'https://covers.openlibrary.org/b/id/10523441-L.jpg', 'Fiction', 'From her place in the store, Klara, an Artificial Friend with outstanding observational qualities, watches carefully the behavior of those who come in to browse.'),
    ('3', 'Normal People', 'Sally Rooney', 13.99, 4.3, 'https://covers.openlibrary.org/b/id/9256870-L.jpg', 'Fiction', 'At school Connell and Marianne pretend not to know each other. He is popular and well-adjusted; she is lonely, proud, and intensely private.'),
    ('4', 'Where the Crawdads Sing', 'Delia Owens', 15.99, 4.6, 'https://covers.openlibrary.org/b/id/10429523-L.jpg', 'Fiction', 'A painfully beautiful first novel that is at once a murder mystery, a coming-of-age narrative, and a celebration of nature.'),
    ('5', 'Project Hail Mary', 'Andy Weir', 18.99, 4.8, 'https://covers.openlibrary.org/b/id/10523442-L.jpg', 'Sci-Fi', 'Ryland Grace is the sole survivor on a desperate, last-chance mission — and if he fails, humanity and the earth itself will perish.'),
    ('6', 'Dune', 'Frank Herbert', 12.99, 4.7, 'https://covers.openlibrary.org/b/id/10523439-L.jpg', 'Sci-Fi', 'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, heir to a noble family tasked with ruling an inhospitable world.'),
    ('7', 'The Three-Body Problem', 'Cixin Liu', 17.50, 4.5, 'https://covers.openlibrary.org/b/id/10523437-L.jpg', 'Sci-Fi', 'Set against the backdrop of China''s Cultural Revolution, a secret military project sends signals into space to establish contact with aliens.'),
    ('8', 'Neuromancer', 'William Gibson', 14.99, 4.4, 'https://covers.openlibrary.org/b/id/10523436-L.jpg', 'Sci-Fi', 'The novel that defined cyberspace — a hacker hired for one last job is pulled into a web of intrigue and artificial intelligence.'),
    ('9', 'Atomic Habits', 'James Clear', 13.99, 4.9, 'https://covers.openlibrary.org/b/id/10523440-L.jpg', 'Self-Help', 'No matter your goals, Atomic Habits offers a proven framework for improving every day. Learn how tiny changes lead to remarkable results.'),
    ('10', 'The 7 Habits of Highly Effective People', 'Stephen R. Covey', 16.99, 4.7, 'https://covers.openlibrary.org/b/id/10523435-L.jpg', 'Self-Help', 'A principle-centered approach for solving personal and professional problems. A must-read for anyone seeking to live with integrity.'),
    ('11', 'Deep Work', 'Cal Newport', 15.50, 4.6, 'https://covers.openlibrary.org/b/id/10523434-L.jpg', 'Self-Help', 'Rules for focused success in a distracted world. Deep work is the ability to focus without distraction on a cognitively demanding task.'),
    ('12', 'Thinking, Fast and Slow', 'Daniel Kahneman', 17.99, 4.8, 'https://covers.openlibrary.org/b/id/10523433-L.jpg', 'Self-Help', 'The phenomenal New York Times bestseller that explores the two systems that drive the way we think.'),
    ('13', 'The Song of Achilles', 'Madeline Miller', 15.99, 4.6, 'https://covers.openlibrary.org/b/id/10523438-L.jpg', 'Fantasy', 'A thrilling and deeply moving tale of gods, kings, immortal fame, and the human heart — a retelling of the Iliad like no other.'),
    ('14', 'The Name of the Wind', 'Patrick Rothfuss', 16.99, 4.7, 'https://covers.openlibrary.org/b/id/10523432-L.jpg', 'Fantasy', 'The riveting first-person narrative of Kvothe, a young man who grows to be one of the most notorious wizards his world has ever seen.'),
    ('15', 'Circe', 'Madeline Miller', 14.99, 4.5, 'https://covers.openlibrary.org/b/id/10523431-L.jpg', 'Fantasy', 'In the house of Helios, god of the sun, a daughter is born — rejected, she turns to mortals for companionship, discovering a power of her own.'),
    ('16', 'The Priory of the Orange Tree', 'Samantha Shannon', 19.99, 4.4, 'https://covers.openlibrary.org/b/id/10523430-L.jpg', 'Fantasy', 'A world divided. A queendom without an heir. An ancient enemy awakens. A timeless epic of dragons, magic, and political intrigue.'),
    ('17', 'The Love Hypothesis', 'Ali Hazelwood', 13.99, 4.5, 'https://covers.openlibrary.org/b/id/10523429-L.jpg', 'Romance', 'A fake relationship between scientists that threatens to throw one of them off balance — a smart, sexy rom-com.'),
    ('18', 'Beach Read', 'Emily Henry', 14.50, 4.6, 'https://covers.openlibrary.org/b/id/10523428-L.jpg', 'Romance', 'A romance writer who no longer believes in love and a literary writer stuck in a rut. They agree to swap genres for the summer.')
on conflict (id) do nothing;
