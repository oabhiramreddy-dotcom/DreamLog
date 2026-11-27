# DreamLog — SnoozeScience Sprint

A React + TypeScript student wellness dashboard built to match the supplied hackathon brief.

## Features
- Nightly sleep logger with overnight-aware duration calculation and 1–5 quality rating.
- Study tracker with date, subject, hours, and 1–5 focus rating.
- Pearson correlation coefficient between paired sleep-duration and focus records.
- Interactive Chart.js scatter plot with an ordinary least-squares linear trendline.
- Weekly sleep debt against an 8-hour nightly baseline.
- Weekly insights based on the student's own recorded data.
- Optimal bedtime helper can be derived from 90-minute cycles (see note below).
- Caffeine logger with a simplified 5-hour half-life estimate.
- Printable wellness report (browser Print → Save as PDF).
- Exam-week timetable generator with a maximum of 8 planned study hours/day and protected 7-hour sleep opportunity.
- 21 days of seeded demo data.
- CSV export and local browser persistence.

## Run locally
1. Install Node.js 20 LTS or newer.
2. Extract this folder.
3. Open a terminal in this folder.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open the local URL shown by Vite.

For a production build, run `npm run build`, then `npm run preview`.

## Data and privacy
This version stores records in the browser's localStorage on the current device. It does not upload personal data to a server. Use Export CSV to keep a backup. Reset demo data restores the sample dataset.

## Statistical notes
- Pearson's r is calculated only from dates that contain both a sleep log and a study focus rating.
- The interface displays a reminder when fewer than 7 paired days are available.
- The trendline uses ordinary least squares.
- Correlation indicates association, not causation. Small samples and subjective focus ratings have limitations.
- Seeded records are demonstration data and must not be presented as real user measurements.

## Scope notes
The bedtime-cycle idea is only a rough planning heuristic; 90-minute sleep cycles are not fixed or predictable for an individual. This build does not claim to predict REM or deep sleep. The caffeine display is a simplified half-life estimate and not medical advice. The exam planner is a suggested routine and should be adjusted around classes, commute, meals and actual exam dates.

## Suggested demo
1. Open Overview and explain the seeded 21-day demo dataset.
2. Show the sleep-vs-focus scatter plot and Pearson r.
3. Add a sleep record with bedtime 23:30 and wake time 07:30; confirm 8.00 hours.
4. Add a study record for the same date and show the chart/insights update.
5. Open Insights and explain correlation, sample-size caveat, trendline and weekly sleep debt.
6. Add a caffeine entry and show the remaining estimate.
7. Generate an exam timetable.
8. Use Print / PDF report and Export CSV.
