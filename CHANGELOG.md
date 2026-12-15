# Changelog

Notable changes to CTRL 27 are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## 1.2.1 - 15 December 2026

### Added

- Fixture Art - Added artwork for 12 more competitions.

### Changed

- Checkboxes - Made empty checkboxes easier to see.

### Fixed

- Portal - Fixed empty gaps in the Overview when your league has finished but you still have a match to play, such as a UEFA Super Cup.
- Portal - Fixed competition names being cut off above the league table, both at Large scaling and in the end-of-season view, which now uses a dropdown.
- Portal - Fixed the club name and league overlapping other details in the pre-season and end-of-season headers in languages with longer labels.
- Portal - Upcoming Fixtures is now hidden when there are none to show.

## 1.2.0 - 10 December 2026

### Added

- Fixture Art - Added artwork for 25 competitions that had none, including LaLiga, Serie A, Ligue 1, MLS and the FA Cup.
- My Profile - Redesigned your manager profile to match the new staff profiles, with job history, scouting knowledge, tendencies and a career timeline.
- Player Profile - Players without a squad number now show their club's kit behind them, and clicking a shirt number switches it to the kit.
- Player Tooltip - Redesigned the player hover tooltip with a club colour header, attributes, recent form and stats.
- Portal - Rebuilt the Overview as tiles, with a next match block showing competition artwork and facts about your opponent, plus pre-season and end-of-season views.
- Processing - Redesigned the Processing panel as a full-screen view with the next match, a seven-day calendar and news.
- Scout Reports - Redesigned the Recommended Players card view.
- Staff Profile - Redesigned the staff Overview in the style of Player Profiles, with a club colour header, job history, attributes, tendencies and a career timeline.
- Training - Added Tactical Effectiveness gauges to Tactical Understanding sessions.

### Changed

- Club Overview - Tidied the layout, and Honours now shows trophy cards with win counts and years.
- Holiday Options - Removed the background fill from option rows.
- Recruitment - Restyled the position pitches, with selected positions highlighted in yellow.

### Fixed

- Calendar - Goals and events in the fixture details panel now sit evenly either side of the divider.
- Database IDs - Restored database IDs on Player Profiles and competition Overviews, and added them to Club Overview. Double-click an ID, then press Ctrl+C (Cmd+C on Mac) to copy it.

## 1.1.0 - 28 November 2026

### Added

- Competition Overview - Redesigned the league and cup Overview with Current Holders, results and fixtures, Team of the Week and stats cards, plus a Predicted League Table during pre-season.
- Trophies - Added support for trophy packs, with a replacement `config.xml` included (see `extras/trophies/README.txt`).
- Individual Training - Added Praise and Criticise buttons to player rows.

### Changed

- Player Profile - Made shirt numbers easier to see.
- Player Profile - Swapped transfer and loan interest for Playing Time Happiness on your own players' reports, and stacked interest values in compact scout reports.
- Squad - Matched the Tactics button to the rest of the toolbar.
- Player Ratings - Made average ratings and form bars easier to read with a consistent colour scale.
- Press Conferences - Improved colour coding for response groups.
- Messages - Made the selected row easier to spot.

### Fixed

- Player Profile - Fixed player happiness to show Overall Happiness.
- Player Profile - Improved the fit of Technical attributes in the compact view.
- Player Profile - Fixed scrolling for long Pros and Cons lists.
- Attributes - Restored optional outlines on attribute ratings.
- Speak To - Fixed clipped speaker headings and Advice badges in the full-page view.
- Processing - Dimmed the screen behind the Processing panel so it no longer looks interactive.

## 1.0.0 - 24 November 2026

### Added

- CTRL 27 theme with updated typography, colours and controls.
- Redesigned Club Site and player profiles.
- Player portraits in formation and match squad views, plus a custom match scoreboard.
- Updated interface icons and backgrounds for competitions and club facilities.
