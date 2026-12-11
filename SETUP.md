# AAYUSH GROUP OF INDUSTRIES — Website + Admin Panel

## Included
- Responsive black-and-gold corporate website
- One Super Admin sign-in page
- Admin management for company profile, industries, team, news and enquiries
- Supabase database integration
- Visitor enquiry form

## Important setup (free-tier friendly)

### 1. Create the database
1. Create a free project at https://supabase.com/.
2. Open **SQL Editor → New query**.
3. Paste all contents of `schema.sql` and run it.
4. Open **Project Settings → API** and copy the Project URL and `anon` / publishable public key.

### 2. Connect the website
1. Open `config.js`.
2. Replace `PASTE_SUPABASE_PROJECT_URL` with your Project URL.
3. Replace `PASTE_SUPABASE_ANON_KEY` with your anon/public key.
4. Save the file. Never use the `service_role` secret key in browser code.

### 3. Create the single Super Admin
1. In Supabase, open **Authentication → Users → Add user**.
2. Create the owner's admin email and a strong password.
3. Keep this login private. Do not enable public sign-up.
4. The SQL policies allow authenticated users to manage content. Since this is a single-admin site, create only the one trusted admin account and do not share credentials.

### 4. Publish free with GitHub Pages
1. Create/sign in to GitHub.
2. Create a public repository, e.g. `aayush-group-website`.
3. Upload `index.html`, `admin.html`, `style.css`, `app.js`, `admin.js`, `config.js`, and the complete `assets` folder (including `aayush-logo.jpg`).
4. Open **Settings → Pages**.
5. Choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
6. GitHub will show the live website URL. The admin URL is the same address followed by `/admin.html`.

## Before launch: replace sample content
Use Admin Panel → Company profile to enter the verified company description, official email, phone and office address. Add actual business verticals and approved team profiles under Industries and Team.

## Current limitations / security note
- This is a starter CMS. It uses Supabase Auth and Row Level Security, but the SQL policy treats any authenticated account as an admin. Create only one Auth user and keep sign-up disabled. For stronger production security, add an explicit admin allowlist policy before inviting any other authenticated users.
- GitHub Pages hosts static files for free; Supabase free-plan limits and availability apply to the database.
- Do not publish personal/private information without authorization.
- The tagline has been entered as supplied, with spelling normalized to “Tomorrow” on the site.
