# Daymark

A minimal habit tracker and daily journal built with HTML, CSS, JavaScript and Supabase. The visual palette uses warm white, terracotta and natural-wood tones.

## Included

- Welcome page, account registration and login
- Private user accounts and persistent cloud data
- Create multiple habits, each with its own journal
- Daily notes and check-ins
- Current consecutive-day streaks
- Monthly calendar with previous-entry navigation
- Recent entry history
- Delete habits (and their entries)

## 1. Create the database

1. Create a project at [Supabase](https://supabase.com).
2. Open **SQL Editor** in your Supabase dashboard.
3. Create a new query.
4. Copy the full contents of `supabase-schema.sql` into it and run it.

## 2. Connect the website

1. In Supabase, open **Project Settings → API** (or **Data API**).
2. Copy your **Project URL** and the **anon/public key**.
3. Open `app.js`.
4. Replace:
   - `YOUR_SUPABASE_PROJECT_URL`
   - `YOUR_SUPABASE_ANON_KEY`

The anon/public key is designed for browser use. Never put a `service_role` or secret key in frontend code. Row Level Security is enabled in the supplied SQL to keep each account's data private.

## 3. Test locally

Because this uses JavaScript modules, don't open `index.html` directly as a file.

You can use Visual Studio's local development server if configured, or use a simple local static server. Then open the local address in your browser. The project does not need a build step.

## 4. Deploy to Netlify

1. Create a GitHub repository and upload the contents of this folder.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Connect the repository.
4. Leave the build command empty.
5. Set the publish directory to `.` (the project root).
6. Deploy.

You can also drag the project folder into Netlify Drop for a quick static deployment.

## Important Supabase authentication setting

For a public deployed website, open **Authentication → URL Configuration** in Supabase and set your deployed site URL as the Site URL. Add your local development URL and deployed URL to the Redirect URLs list if you use email confirmation.

For an easier first test, you can temporarily turn off email confirmation under **Authentication → Providers → Email**. For a real public launch, consider keeping email confirmation enabled.

## Streak behaviour

A check-in counts once per habit per calendar date. A current streak counts backwards from today; if today has not been checked in, it can continue from yesterday. Missing a full day breaks the current streak. Older entries remain in the journal and calendar.

## Current scope / next improvements

This is a first working version. The current streak is calculated from saved check-in dates. Future improvements could include editing habit details, custom reminders, timezone preferences, weekly goals, and a longest-streak display.
