// Publication dates live in the source URLs. Event dates below refer to the map log,
// not necessarily the date an image was released. Keep each photograph in one scene.
export const sources = {
  hopes: '01/07/2025-in-google-street-view-from-last-year-to-what-lies-ahead',
  guatemala: '02/16/google-street-view-returns-to-guatemala',
  islands: '03/19/remote-island-street-view',
  collection: '06/10/more-guatemalan-dominican-cities-added-street-view',
  ghana: '06/15/google-street-view-returns-to-ghana-after-a-decade',
  georgia: '06/17/google-street-view-finally-arrives-in-georgia',
  balkans: '07/04/google-maps-roll-outs-new-imagery-for-the-western-balkans',
  kosovo: '07/29/google-launches-street-view-in-kosovo',
  august: '09/01/last-month-on-google-street-view-august-2026',
  jamaica: '09/28/google-street-view-vehicles-hit-the-roads-of-jamaica-mapping-campaign',
  armenia: '10/01/last-month-on-google-street-view-september-2026',
  laos: '10/18/google-street-view-cars-makes-a-long-awaited-return-to-laos',
  north: '10/23/mapping-the-taiga-the-extreme-journey-through-alaska-and-nwt',
  uruguay: '10/30/uruguay-get-its-first-google-street-view-update-after-a-decade',
  gulf: '11/29/google-street-views-expanding-operations-across-the-middle-east',
  december: '12/08/google-street-view-releases-major-updates-across-the-world',
};

export const chapters = {
  opening: 'The roads between us',
  archive: 'Two dates on a pin',
  crossings: 'When the lines filled in',
  pulse: 'The shape of a year',
  atlas: 'From north to south',
  people: 'Who put the pin there?',
  horizon: 'Still watching, 2027',
  notes: 'Sources & methods',
};

export function crossings({ events: e, geo }) {
  const country = code => geo.countries.find(c => c.code === code);
  return [
    {
      id: 'georgia', label: 'June', place: 'Ghana & Georgia', title: 'A return and a first.',
      event: 'georgia', refs: ['ghana', 'georgia', 'august'],
      text: [
        `In Ghana, try turning off the main road. Much of what we had to go on was a pass from 2016. In June we could follow side streets through Accra and Kumasi. By August the search had reached the savanna. Ghana went from its first update in our log on June 12 to ${country('GH')?.updates} by our cutoff.`,
        `On June 16, ${e.georgia.members} of us posted ${e.georgia.count} Google Street View updates from Georgia, the first official Street View coverage in the Caucasus. Our story went up on June 17. Google’s announcement followed on June 22. By then we could already follow the road up to Mestia.`,
        'The images we could open were filmed in 2025. A car seen near Kutaisi airport on June 16 belonged to the next chapter of the search. One country, two very different things to put on the map.'
      ],
    },
    {
      id: 'balkans', label: 'July', place: 'Western Balkans', title: 'The gap in the middle.',
      event: 'balkans', refs: ['balkans', 'kosovo'],
      text: [
        `On July 2, ${e.balkans.count} of our ${e.balkans.globalCount} Google Street View updates came from four neighbours: Serbia, North Macedonia, Albania and Montenegro. We were looking through imagery from three different years, much of it shot with the portable camera we call Smallcam.`,
        `Look between them. Kosovo was missing from that first batch. Then, on July 27, ${e.kosovo.members} contributors logged ${e.kosovo.count} Google Street View updates there. Our write-up followed two days later.`,
        'On the M9, we could finally trace the bends through Rugova Canyon. On the R-114 near Prizren, we could do something stranger: leave the October snow and find the road again in spring.'
      ],
    },
    {
      id: 'north', label: 'Aug – Oct', place: 'Alaska & northern Canada', title: 'Seventeen summers later.',
      refs: ['august', 'north'],
      text: [
        'In August, the old views of Alaska started giving way. Checking the far north meant coming back week after week. The Dalton Highway appeared in sections on its way to Prudhoe Bay.',
        'Across the border, compare two Julys on the Klondike Highway. In 2009, fog swallowed the view. In 2026 the mountains came back into it. On the Dempster, too, we could finally move beyond the 2009 drive.',
        'And then the comparison itself ran out. The road from Inuvik to Tuktoyaktuk opened in 2017. No amount of searching the old drive could have taken us all the way to that Arctic shore.'
      ],
    },
    {
      id: 'uruguay', label: 'Oct 29', place: 'Uruguay', title: 'A country in a day.',
      event: 'uruguay', refs: ['uruguay'],
      text: [
        'For a decade, going back to Uruguay largely meant going back to 2015. This time, beyond Montevideo, we could turn into towns like Tranqueras and Lascano for the first time.',
        `The drives stretched from March 2025 to June 2026. The part we can measure took a single UTC day: on October 29, ${e.uruguay.members} people shared ${e.uruguay.count} Google Street View updates in ${e.uruguay.posts} posts spanning ${e.uruguay.regions} department labels.`,
        'The pickups carried different generations of equipment, from a Gen 4 Trekker to Smallcam. Follow the dates and a single day on our map opens into more than a year on the road.'
      ],
    },
  ];
}

export const watchlist = [
  ['Collection documented', 'Jamaica & Laos',
    'In September we had a car on Hagley Park Road in Kingston. In October, word of another campaign starting in Vientiane. By December we could place the Jamaica Automobile Association in Ocho Ríos and Digital Divide Data in Luang Prabang.', ['jamaica', 'laos', 'december']],
  ['A lead, not a launch', 'Armenia',
    'Georgia gave us a way into the Caucasus. A recruitment notice raised a question about its neighbour. Yerevan already has a history of independent photography and of images being taken down to protect people. A job listing tells us neither what will be filmed nor what should be made public.', ['armenia']],
  ['Our open question', 'What fits on a smaller rig?',
    'After mountain pickups in Georgia and a change of rig in Uruguay, the useful test for Smallcam is a turn off the main road. Will the next pass connect two stretches we can already see, or take us down a street we have never been able to enter? The tags in our log give us a starting point, not a forecast.', ['georgia', 'uruguay', 'december']],
];
