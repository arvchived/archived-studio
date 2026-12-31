# Archived Studio: project notes

Read this first at the start of any session on this repo.

## What this is
The portfolio of Archived Studio (formerly VANTA): websites for Milwaukee shops, and graphics for Roblox games (mainly RH2: The Journey). Static site, no build step, deployed on Vercel from GitHub (`arvchived/archived-studio`, Vercel team `archived-studio`). Every push to `main` is live in about a minute, so ask the owner first.

## The idea ("Next slide", Dec 28, 2026, live since Dec 29)
An old slide projector in a dark Milwaukee room throws the real work on a Cream City brick wall. Every scroll is the next slide: the word "archived", Elev8's page, the Season 5 banner, then an empty slide for the visitor. You go through the light and the screen is paper. Then: the two live sites, the plans, eight art pieces to pick from, the rate card, about, the form inside the empty slide's light, the fine print.

The owner liked this design. On the same day he turned down a separate phone layout (upright slides filling the screen, swipe strips, plan tabs): "go back to what we had before". Keep the phone layout as it is.

## Undo
- The version before this one is `6bb6712` (live from Dec 25, 2026: the dotted word, the picker, the 3D walk). The one before that is `3e97499`.
- To go back: `git revert` the commits after `6bb6712`, then push. Or ask Claude: "roll the portfolio back".
- The small polish of Dec 30, 2026 is one commit on top of `f11663c`. Revert only that one to undo it.

## Files
- `index.html`, `styles.css`, `404.html`
- `main.js`: the scroll film, the wall of slides, the phone menu
- `film.js`: made by a script. Where the light is in each picture of the film
- `form.js`: the form
- `film/wide.mp4` (computer) and `film/tall.mp4` (phone, 4.4 MB). Every picture in them is a full one, so the page can jump to any of them while you scroll. A film exported the normal way will stutter.
- `pics/`: `stop1.jpg` to `stop4.jpg` are the sharp stills at the four slides (`p` = phone). `artD-` and `artP-` are the wall with each art piece (computer, phone), `s-` are the small slides. `askD.jpg` and `askP.jpg` sit behind the form.
- `fonts/`: Archivo (everything) and Grenze Gotisch (the rate card), both free to use, licences next to them. Nothing loads from outside except the form service.
- The room was rendered on the owner's PC. The scripts, all 424 pictures and the design files are in `archived-studio/docs/portfolio-revamp-dec-2026/` there, not in this repo.

## Rules that are easy to break
- `PLAN` in `main.js` adds up to 3.97. The same number is in `styles.css` at `.film`. Change both or neither.
- `--s`, `--l` and `--bar` in `styles.css`: the screen with and without a phone's browser bars. The film uses the tall one so no dark strip shows under the bright screen at the end.
- Under 1024px wide, `.room img` in `styles.css` has the shape of the `artP-` pictures (39 / 43) written in. Without it the page grows by about 200px when the picture arrives, and visitors on phones who tapped a menu link land in the wrong spot. If those pictures ever change shape, change it there too.
- `scroll-margin-top` on `.sites`, `.wall` and `.ask` in `styles.css` keeps their headings out from under the menu bar after a tap on a link. If you move a heading or change the bar, tap every menu link again on a phone and a computer.
- The form has to stay inside the light, so its error words sit on the label's line and nothing moves. The sizes come from the picture (`--u`).
- Hover looks are only for a mouse (`@media (hover: hover) and (pointer: fine)`), so nothing stays lit after a tap on a phone. Anything new you can press needs its own `:active` look.
- On phones the words in the last slide fade out before the zoom pushes them past the edges (`lo` in `main.js`).
- The safety rules in `vercel.json` allow no scripts, styles or `style="..."` written inside the page. Put them in the files. The film plays from a `blob:` address, which is allowed for video only.
- Less motion or data saver turned on: the stills, no film. No scripts: one still, all the words and prices, and an email address.
- Old addresses still work: `/#services`, `/#contact`, `/#work`, `/?for=websites`, `/?for=game-art`, `/?for=posters` (see `RENAMED` in `main.js`).

## Design
- Colors: night `#0b0c11`, ink `#17171b`, paper `#f4f0e7`, light `#f4f1ea`, dim `#bdbbb8`, gray `#5b5955`, yellow `#ffc53d`.
- Type: Archivo, condensed and heavy for headlines, normal for reading. The lowercase blackletter wordmark is a drawing, in `index.html` and `404.html`.
- The rate card in front of the yellow folder is kept exactly as the owner picked it (Dec 25, 2026). Turned down: numbered circles on a dashed line, ruled steps, an influencer poster sheet, pay tiles, a pill row for ways to pay. Pay handles are not shown on the site.
- The folder's curve is a small drawing inside `styles.css` with its own copy of the yellow.
- No refund wording anywhere (the owner removed it).
- Share picture `icons/og-image.jpg`: only the word, nothing else (the owner's rule). It's cut from the first slide. Raise `?v=` in `index.html` when it changes, chats keep old ones.

## Content
- Prices (USD): simple site $80 + $20 a month, 3D site $100 + $35 a month, booking site $150 + $50 a month for the whole business. Thumbnail + icon $25, one of them $15, graphic design $20, flyer $10, logo bundle $15, clothing bundle $40. They stand in the first screen, the plans, the rate card and the description. Change them everywhere.
- Real sites only. No made-up shops (the owner took the demos off on Dec 24, 2026). Elev8 is a client, Finish Line GED a personal project. Elev8 books through each barber's Booksy, so never call it an example of the booking plan.
- 80M+ is visits across the Roblox games designed for. 20K+ is YouTube views on videos carrying the thumbnails and art.
- When Elev8 or Finish Line change their look, retake their pictures: `elev8-home`, `elev8-phone`, `elev8-barber`, `ged-home`, `ged-phone`, `ged-cards`, and slide 2 of the film.

## The form
- Posts to FormSubmit for archivedstudio.mke@gmail.com (switched on in October 2026). People who choose email get an automatic reply with a link to the prices. People who choose phone don't.
- If sending fails, the words stay in the form and a link opens the same message as an email.
- Plan links carry `data-topic`, which must match a line in the form's "What do you need?" list.
- Never send a test through the live form. Tests catch the request on the computer.

## Add an art piece
1. Render the wall with the new picture, computer and phone, and make the small slide (330 by 250). The scripts are with the design files, see `port-walls.mjs` and `port-pics.mjs`.
2. Save them as `pics/artD-name.jpg`, `pics/artP-name.jpg`, `pics/s-name.webp`.
3. Add a line to `ART` in `main.js`. The row holds eight (four by two on phones). With more, change the grid in `styles.css` at `.slides`.

## Checked on Dec 28, 2026
Same as the approved design, compared picture by picture at 1920, 1440, 1366, 1024, 768, 412, 390, 360, 320 and a phone held sideways. The form at 14 sizes (empty, wrong, too long, pressed twice, no connection). Links, menu, keyboard, less motion, data saver, no scripts, missing pictures. Accessibility scan: nothing found. Speed test: phone 92, computer 100.

Not checked: a real iPhone or Android, Safari, Firefox, a real message through the form.
