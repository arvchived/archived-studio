/* =====================================================================
   ALL THE WORK AND SECTIONS ON THE SITE LIVE IN THIS FILE.
   Edit here and the picker, the buttons and the pages update themselves.

   ADD A PIECE OF WORK
   1. Put the picture in the "work" folder as name.webp. Smaller copies are optional
      and keep phones fast: name-sm.webp (960 wide, posters 768) and, for wide art,
      name-md.webp (1280 wide). If a copy is missing, the full picture is used.
   2. Copy one block in "work" below, paste it, and change the words.
      in: which sections it shows in. One or more section ids.
      Order in the list = order on the page.

   ADD A SECTION
   Copy one block in "sections", give it a new id, and use that id in
   the "in" list of some work. Its link is then  /?for=the-id

   Watch the commas: every block ends with  },
   ===================================================================== */
window.ARCHIVED = {

  sections: [
    {
      id: 'websites',                      // used in the link: /?for=websites
      button: 'websites',                  // short name on the switch buttons
      card: 'a website',                   // big name on the first screen
      about: 'For your shop or business.',
      price: 'from $80 + $20 / month',
      image: 'site-elev8',                 // picture file name, without the ending
      heading: 'websites for your business.',
      text: "Sites I've built, then the plans and prices.",
      prices: ['plans'],                   // which prices to show: plans, game, design, websites
    },
    {
      id: 'game-art',
      button: 'game art',
      card: 'game art',
      about: 'Thumbnails and icons for Roblox.',
      price: 'from $15',
      image: 'thumb-season5-toronto',
      heading: 'graphics for games people actually play.',
      text: "80M+ visits across the Roblox games I've designed for. Pick any piece to see it bigger. Prices are below.",
      prices: ['game'],
    },
    {
      id: 'posters',
      button: 'posters',
      card: 'posters and graphics',
      about: 'Banners, flyers and logos too.',
      price: 'from $10',
      image: 'poster-next-journey',
      heading: 'posters and graphics.',
      text: 'Posters, banners and announcements. I also make flyers, logos and clothing designs. Prices are below.',
      prices: ['design'],
      showFirst: 'poster',                 // the kind of work that leads this section
      groupNames: { thumbnail: 'banners and announcements' }, // friendlier name for wide art in this section
    },
  ],

  // the "see everything" view
  everything: {
    button: 'all',
    heading: 'all the work.',
    text: 'Game art, posters and websites in one place. Pick any piece to see it bigger.',
  },

  /* kind: thumbnail (wide), icon (square), poster (tall) or website.
     walk: its place in the 3D "walk the archive" scroll. Leave it out to skip the walk. */
  work: [
    {
      kind: 'thumbnail', file: 'thumb-season5-toronto', walk: 1,
      title: 'Season 5 launch banner', note: 'RH2: The Journey',
      describe: 'Season 5 launch banner with three RH2 players and the Toronto logo on yellow',
      in: ['game-art', 'posters'],
    },
    {
      kind: 'thumbnail', file: 'thumb-nathan-smith', walk: 3,
      title: 'Nathan Smith player feature', note: 'RH2: The Journey',
      describe: 'Nathan Smith holding a basketball over a distressed blue and black backdrop',
      in: ['game-art', 'posters'],
    },
    {
      kind: 'thumbnail', file: 'thumb-get-into-the-spirit', walk: 5,
      title: 'Get Into the Spirit', note: 'Halloween event',
      describe: 'Get Into the Spirit Halloween thumbnail with three costumed characters on orange',
      in: ['game-art'],
    },
    {
      kind: 'thumbnail', file: 'thumb-trick-or-treat', walk: 7,
      title: 'Trick or Treat', note: 'Halloween event',
      describe: 'Trick or Treat thumbnail with three costumed characters on a couch by candlelight',
      in: ['game-art'],
    },
    {
      kind: 'thumbnail', file: 'thumb-season5-intro', walk: 8,
      title: 'Season 5 player intro', note: 'RH2: The Journey',
      describe: 'Collage introducing a Toronto player for RH2 Season 5',
      in: ['game-art', 'posters'],
    },
    {
      kind: 'icon', file: 'icon-smith-point-guard', walk: 2,
      title: 'Smith, point guard', note: 'Player icon',
      describe: 'Square icon of Nathan Smith dribbling, labelled point guard',
      in: ['game-art'],
    },
    {
      kind: 'icon', file: 'icon-happy-halloween', walk: 6,
      title: 'Happy Halloween', note: 'Event icon',
      describe: 'Square Halloween icon with a caped character in a dark city',
      in: ['game-art'],
    },
    {
      kind: 'poster', file: 'poster-next-journey', walk: 4,
      title: 'On to the next journey', note: 'Season 5 poster',
      describe: 'On to the Next Journey poster with four RH2 players under a large red headline',
      in: ['posters', 'game-art'],
    },
    {
      kind: 'website', file: 'site-elev8', address: 'elev8barbershop.com',
      title: 'elev8 barbershop',
      note: "A full site for a West Allis barbershop: a particle ELEV8 logo, cuts that turn from black and white to color as you scroll, and Book buttons that go straight to each barber's Booksy.",
      madeWith: 'Three.js, GSAP, Supabase, Vercel',
      link: 'https://elev8barbershop.com', linkText: 'Visit the site',
      in: ['websites'],
    },
    {
      kind: 'website', file: 'site-finish-line-ged', address: 'finish-line-ged.vercel.app',
      title: 'finish line ged',
      note: 'A free Wisconsin GED study site: lessons from the basics up, timed practice tests, the civics test, and flash cards two people can play together.',
      madeWith: 'HTML, CSS, JavaScript, Vercel',
      link: 'https://finish-line-ged.vercel.app', linkText: 'Visit the site',
      in: ['websites'],
    },
    {
      kind: 'website', file: 'site-archived-studio', address: 'archived-studio.vercel.app',
      title: 'archived studio',
      note: 'This site. A particle intro, a chrome centerpiece that follows your cursor, and a scroll-driven flight through the archive.',
      madeWith: 'Three.js, GSAP, Lenis, Vercel',
      link: '#top', linkText: "You're on it",
      in: ['websites'],
    },
  ],
};
