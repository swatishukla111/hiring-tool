# Hiring Tool

Find candidates from Google results, review them, and contact them on LinkedIn by hand.

## Host on Vercel (for sharing)

1. Log in at vercel.com with GitHub and import this repository.
2. Before you deploy, add two Environment Variables:
   - `SERPER_KEY`: your Serper API key
   - `TEAM_PASSWORD`: a new password of at least 16 characters
3. Deploy, then share the link and the password only with people who should search.

If you change a variable later, redeploy for it to take effect.

## First use

Open the link, go to **Settings**, add the team password, booking link, company name and your name, then save.

On the GitHub Pages version there is no backend, so each person adds their own Serper key instead.

## Keep private

- Never upload an API key, password or candidate list to this repository.
- Candidates are saved only in your browser, and each person has their own list. On a shared computer, use **Delete all data from this browser** when you finish.
- Clearing browser data also deletes the list, so download the CSV regularly.

## Limits

- Scores are based on short Google previews. Open each profile before you approve it.
- You send every LinkedIn message yourself.
- The tool cannot see bookings. Change the status to **Booked** when your calendar tells you.
