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
   In "text", words in [square brackets] become the link that jumps to the prices.

   Watch the commas: every block ends with  },
   If one is missing, the page says "The work didn't load" and still shows the prices and the reply card.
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
      text: "Sites I've built, two made-up shops you can play with, then the [plans and prices].",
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
      text: "80M+ visits across the Roblox games I've designed for. Pick any piece to see it bigger. [Prices are below].",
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
      text: 'Posters, banners and announcements. I also make flyers, logos and clothing designs. [Prices are below].',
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
      kind: 'website', file: 'site-elev8', address: 'elev8barbershop.com', big: true,
      title: 'elev8 barbershop',
      about: 'Client site, West Allis. Live since October 2026.',
      story: [
        "Five barbers, each with their own Booksy page, and phone photos that didn't match.",
        'So you pick your barber on one page, and every photo starts out black and white so they look like one shoot.',
        "Now one link shows all five, and each Book button opens that barber's Booksy.",
      ],
      describe: "Elev8's pick your barber section: five names in a list, then Esteban's photos and a red Book button.",
      link: 'https://elev8barbershop.com', linkText: 'Visit elev8barbershop.com',
      madeWith: 'Three.js, GSAP and Supabase',
      in: ['websites'],
    },
    {
      kind: 'website', file: 'site-finish-line-ged', address: 'finish-line-ged.vercel.app', big: true,
      title: 'finish line ged',
      about: 'Personal project. Free to use.',
      story: [
        'Going back for a Wisconsin GED as an adult means five tests and a lot of school words.',
        'So I built it like a study binder: colored tabs, big text, plain words, and flash cards two people can play.',
        "It's free with no sign-up, and your progress stays saved on your own phone or computer.",
      ],
      describe: 'The Finish Line GED home page, styled like a study binder with colored tabs.',
      link: 'https://finish-line-ged.vercel.app', linkText: 'Open Finish Line',
      madeWith: 'HTML, CSS and JavaScript',
      in: ['websites'],
    },
    {
      kind: 'website', file: 'concept-rotor-house', address: 'concepts/rotor-house',
      title: 'rotor house',
      about: 'Concept by Archived Studio. The business is made up.',
      story: [
        "You can't see your own brakes, so a repair price is hard to trust.",
        'So the wheel comes apart as you scroll and shows you the pads, the caliper and the rotor.',
        'Wear a pad down with the slider, or pick the noise your car makes to see the likely cause.',
      ],
      describe: 'A car wheel pulled apart on a yellow page, with the red caliper, the hub, the rotor and the tire labeled.',
      link: '/concepts/rotor-house', linkText: 'Take the wheel apart',
      in: ['websites'],
    },
    {
      kind: 'website', file: 'concept-three-strings', address: 'concepts/three-strings',
      title: 'three strings',
      about: 'Concept by Archived Studio. The business is made up.',
      story: [
        "A piano slips out of tune slowly, so it's easy to stop hearing it.",
        "So this piano tuner's page starts out of tune, and the headlines print double.",
        'Slide the two strings until the wobble stops. The letters line up and the page turns from red to green.',
      ],
      describe: 'The Three Strings page out of tune: a doubled white headline on red, above three piano strings.',
      link: '/concepts/three-strings', linkText: 'Tune the page',
      in: ['websites'],
    },
    {
      kind: 'website',                     // no picture: people are already looking at it
      title: 'archived studio',
      about: "This site. You're on it.",
      story: [
        'This site used to show everybody everything, whether they ran a shop or a game.',
        'Now it asks what you need first, then shows only that work and its prices.',
      ],
      link: '#top', linkText: 'Back to the first screen',
      madeWith: 'Three.js, GSAP and Lenis',
      in: ['websites'],
    },
  ],
};
