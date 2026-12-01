export interface AdventDayContent {
  day: number;
  themeTitle: string;
  motif: string;
  joke: {
    setup: string;
    punchline: string;
  };
  trivia: {
    question: string;
    options: [string, string, string];
    correctIndex: 0 | 1 | 2;
    explanation: string;
  };
  riddle: {
    prompt: string;
    answer: string;
  };
  funFact: {
    title: string;
    detail: string;
  };
}

/**
 * Classic scrambled Advent Calendar door arrangement (1–24)
 * Keeps kids delighted hunting across the village sky for today's number.
 */
export const SHUFFLED_DOOR_ORDER: number[] = [
  14, 3, 21, 7, 19, 1,
  9, 23, 12, 4, 16, 10,
  2, 18, 6, 24, 11, 20,
  15, 8, 22, 13, 5, 17,
];

export const SEQUENTIAL_DOOR_ORDER: number[] = Array.from({ length: 24 }, (_, i) => i + 1);

export const ADVENT_DAYS: AdventDayContent[] = [
  {
    day: 1,
    themeTitle: 'The First Snowfall',
    motif: '❄️',
    joke: {
      setup: 'What do snowmen eat for breakfast?',
      punchline: 'Frosted Flakes and ice-Krispies!',
    },
    trivia: {
      question: 'How many sides does a classic snow crystal almost always have?',
      options: ['Four sides', 'Six sides', 'Eight sides'],
      correctIndex: 1,
      explanation: 'Water molecules link together in hexagons when they freeze, giving nearly every snowflake six-fold symmetry!',
    },
    riddle: {
      prompt: 'I fall from the winter sky without ever getting hurt, and I vanish the moment you hold me in your hand. What am I?',
      answer: 'A snowflake!',
    },
    funFact: {
      title: 'No Two Snowflakes Alike',
      detail: 'Because every falling snowflake travels through slightly different temperatures and humidity on its trip to the ground, each crystal grows its own one-of-a-kind pattern.',
    },
  },
  {
    day: 2,
    themeTitle: 'Reindeer Flight School',
    motif: '🦌',
    joke: {
      setup: 'Why did the reindeer wear sunglasses on December 2nd?',
      punchline: 'Because Rudolph’s nose was shining so bright!',
    },
    trivia: {
      question: 'Which reindeer is famous for leading Santa’s sleigh on a foggy Christmas Eve?',
      options: ['Comet', 'Rudolph', 'Blitzen'],
      correctIndex: 1,
      explanation: 'Rudolph was created in 1939 by Robert L. May as a storybook hero whose glowing red nose guided Santa safely through winter fog.',
    },
    riddle: {
      prompt: 'I have antlers on my head, hooves that love the snow, and I can pull a flying sleigh wherever Santa needs to go. Who am I?',
      answer: 'A reindeer!',
    },
    funFact: {
      title: 'Clicking Knees in the Snow',
      detail: 'Real Arctic reindeer have tiny tendons in their feet that click when they walk—helping the whole herd stay together in thick snowy blizzards!',
    },
  },
  {
    day: 3,
    themeTitle: 'Gingerbread Bakery',
    motif: '🍪',
    joke: {
      setup: 'What do you put on a gingerbread man’s bed?',
      punchline: 'A cookie sheet!',
    },
    trivia: {
      question: 'Which famous fairy tale helped make gingerbread houses a beloved Christmas tradition?',
      options: ['Hansel and Gretel', 'Goldilocks', 'Cinderella'],
      correctIndex: 0,
      explanation: 'After the Brothers Grimm published Hansel and Gretel in 1812, German bakers started creating decorated gingerbread cottages for Christmas!',
    },
    riddle: {
      prompt: 'I wear icing buttons and gumdrop shoes, I smell like cinnamon, and I run as fast as I can. What am I?',
      answer: 'A gingerbread man!',
    },
    funFact: {
      title: 'The Giant Gingerbread Record',
      detail: 'The largest gingerbread house ever built was the size of a tennis court and used over 1,800 pounds of butter and 7,200 pounds of flour!',
    },
  },
  {
    day: 4,
    themeTitle: 'Northern Lights Glow',
    motif: '🌌',
    joke: {
      setup: 'What kind of music do elves listen to while wrapping presents?',
      punchline: 'Wrap music!',
    },
    trivia: {
      question: 'What is another famous name for the Northern Lights?',
      options: ['Aurora Borealis', 'Solar Rainbow', 'Polar Comet'],
      correctIndex: 0,
      explanation: 'Aurora Borealis comes from the Roman goddess of dawn (Aurora) and the Greek word for the north wind (Boreas).',
    },
    riddle: {
      prompt: 'I dance like green and violet ribbons across the freezing Arctic sky, yet I make no sound at all. What am I?',
      answer: 'The Northern Lights (Aurora Borealis)!',
    },
    funFact: {
      title: 'Space Weather Paints the Sky',
      detail: 'The Northern Lights appear when tiny charged particles from the Sun meet gases high in Earth’s atmosphere—oxygen glows green, while nitrogen shimmers purple and blue.',
    },
  },
  {
    day: 5,
    themeTitle: 'Peppermint Swirls',
    motif: '🍬',
    joke: {
      setup: 'Why was the candy cane invited to every Christmas party?',
      punchline: 'Because it was always in mint condition!',
    },
    trivia: {
      question: 'What were the very first candy canes in the 1600s shaped like?',
      options: ['Straight white sugar sticks', 'Green peppermint rings', 'Red chocolate stars'],
      correctIndex: 0,
      explanation: 'Early candy canes were plain white sticks! The curved shepherd’s hook and red peppermint stripes arrived later.',
    },
    riddle: {
      prompt: 'I am dressed in red and white stripes, shaped like a letter J, and taste cool and sweet on a winter day. What am I?',
      answer: 'A candy cane!',
    },
    funFact: {
      title: 'Billions of Peppermint Stripes',
      detail: 'Over 1.7 billion candy canes are made every holiday season, and almost all of them are twisted while the warm sugar is still stretchy like taffy!',
    },
  },
  {
    day: 6,
    themeTitle: 'Cozy Mittens & Scarves',
    motif: '🧤',
    joke: {
      setup: 'What did one snowman say to the other snowman?',
      punchline: 'Do you smell carrots?',
    },
    trivia: {
      question: 'Which holiday saint is celebrated across many European countries on December 6th with treats left in shoes?',
      options: ['Saint Nicholas', 'Saint Patrick', 'Saint Valentine'],
      correctIndex: 0,
      explanation: 'On Saint Nicholas Day (December 6), children in countries like Germany and the Netherlands polish their boots for small gifts and chocolate coins.',
    },
    riddle: {
      prompt: 'I wrap snugly around your neck to keep the frosty wind away, and snowmen love to borrow me too. What am I?',
      answer: 'A winter scarf!',
    },
    funFact: {
      title: 'Mittens Beat Gloves for Warmth',
      detail: 'Mittens keep fingers noticeably warmer than gloves because your fingers share body heat inside one cozy pocket instead of being separated!',
    },
  },
  {
    day: 7,
    themeTitle: 'Evergreen Pine Forest',
    motif: '🎄',
    joke: {
      setup: 'Why was the Christmas tree so bad at knitting?',
      punchline: 'Because it kept dropping its needles!',
    },
    trivia: {
      question: 'Which country started the modern tradition of bringing decorated evergreen Christmas trees indoors?',
      options: ['Germany', 'Australia', 'Brazil'],
      correctIndex: 0,
      explanation: 'Families in Germany began decorating indoor evergreen trees with apples, nuts, and candles in the 16th century.',
    },
    riddle: {
      prompt: 'I stand tall inside your living room wearing tinsel, baubles, and glowing stars, yet I never take a single step. What am I?',
      answer: 'A Christmas tree!',
    },
    funFact: {
      title: 'A Slow-Growing Holiday Star',
      detail: 'A typical 6-to-7-foot Christmas tree takes around 7 to 10 years to grow on a farm before it is ready to sparkle in someone’s home.',
    },
  },
  {
    day: 8,
    themeTitle: 'Arctic Penguins at Play',
    motif: '🐧',
    joke: {
      setup: 'How does a penguin build its house?',
      punchline: 'Igloos it together!',
    },
    trivia: {
      question: 'Where do wild penguins live on Earth?',
      options: ['Near the North Pole', 'In the Southern Hemisphere', 'Inside Arctic pine forests'],
      correctIndex: 1,
      explanation: 'Even though cartoons pair them with polar bears, wild penguins live in the Southern Hemisphere—like Antarctica, New Zealand, and South America!',
    },
    riddle: {
      prompt: 'I wear a black-and-white tuxedo all year round, I cannot fly in the sky, yet I soar like a rocket underwater. What am I?',
      answer: 'A penguin!',
    },
    funFact: {
      title: 'Belly-Sliding Express',
      detail: 'Penguins save huge amounts of energy on snowy slopes by flopping onto their bellies and pushing with their feet—a move scientists call "tobogganing!"',
    },
  },
  {
    day: 9,
    themeTitle: 'Hot Cocoa & Marshmallows',
    motif: '☕',
    joke: {
      setup: 'What do you call a snowman in the middle of summer?',
      punchline: 'A puddle!',
    },
    trivia: {
      question: 'What plant do real chocolate and cocoa beans grow on?',
      options: ['Cacao trees', 'Pine bushes', 'Maple vines'],
      correctIndex: 0,
      explanation: 'Chocolate comes from roasted seeds inside large colourful pods that grow directly on the trunks of tropical cacao trees.',
    },
    riddle: {
      prompt: 'I am warm and chocolaty in a winter mug, topped with tiny white pillows that slowly melt away. What am I?',
      answer: 'Hot cocoa with marshmallows!',
    },
    funFact: {
      title: 'Ancient Marshmallow Roots',
      detail: 'Long before modern fluffy marshmallows existed, treats were made using sweet sap from the actual marshmallow plant that grows in damp meadows!',
    },
  },
  {
    day: 10,
    themeTitle: 'Elves’ Toy Workshop',
    motif: '🧸',
    joke: {
      setup: 'What do elves learn first at North Pole school?',
      punchline: 'The Elf-abet!',
    },
    trivia: {
      question: 'According to classic Christmas songs, what does Santa check twice before Christmas Eve?',
      options: ['His sleigh tyres', 'His list', 'His snow boots'],
      correctIndex: 1,
      explanation: 'Santa makes a list and checks it twice to make sure every child’s gift is packed safely aboard the sleigh!',
    },
    riddle: {
      prompt: 'I have pointy shoes with tiny jingling bells, I love building toys, and I work at the very top of the world. Who am I?',
      answer: 'One of Santa’s elves!',
    },
    funFact: {
      title: 'A Special North Pole Postcode',
      detail: 'In Canada, children can address letters to Santa Claus using the real official postal code H0H 0H0—spelled just like "Ho Ho Ho!"',
    },
  },
  {
    day: 11,
    themeTitle: 'Jingle Bell Melodies',
    motif: '🔔',
    joke: {
      setup: 'What do you get if you cross a bell with a skunk?',
      punchline: 'Jingle Smells!',
    },
    trivia: {
      question: 'Which famous winter song was the very first song ever played in outer space?',
      options: ['Silent Night', 'Jingle Bells', 'Deck the Halls'],
      correctIndex: 1,
      explanation: 'In December 1965, astronauts Wally Schirra and Thomas Stafford surprised Mission Control by playing Jingle Bells on a tiny harmonica and sleigh bells aboard Gemini 6!',
    },
    riddle: {
      prompt: 'I have a golden tongue inside me, I never speak a word, yet everyone smiles when I ring across the snow. What am I?',
      answer: 'A jingle bell!',
    },
    funFact: {
      title: 'Written for Sleigh Races',
      detail: 'James Lord Pierpont originally wrote "Jingle Bells" in 1857 under the title "The One Horse Open Sleigh" to celebrate winter sleigh rides in Massachusetts.',
    },
  },
  {
    day: 12,
    themeTitle: 'Halfway to Christmas Eve',
    motif: '⭐',
    joke: {
      setup: 'Why is Santa always so good at karate?',
      punchline: 'Because he has a black belt!',
    },
    trivia: {
      question: 'In "The Twelve Days of Christmas," what gift is given on Day 5?',
      options: ['Five golden rings', 'Five French hens', 'Five leaping lords'],
      correctIndex: 0,
      explanation: 'Five golden rings is the famous centerpiece line everyone loves to sing extra loudly!',
    },
    riddle: {
      prompt: 'You hang me high on the very tip-top of the tree so I can watch over all the presents below. What am I?',
      answer: 'A Christmas star!',
    },
    funFact: {
      title: '364 Gifts in One Song!',
      detail: 'If you add up every single present mentioned across all twelve verses of "The Twelve Days of Christmas," you end up with 364 gifts—almost one for every day of the year!',
    },
  },
  {
    day: 13,
    themeTitle: 'Robin in the Holly',
    motif: '🐦',
    joke: {
      setup: 'Why do birds fly south for the winter?',
      punchline: 'Because walking takes way too long!',
    },
    trivia: {
      question: 'Why did bright red-breasted robins become a classic picture on UK Christmas cards?',
      options: ['Victorian postmen wore bright red coats', 'Robins deliver letters in snow', 'Robins only sing on December 25th'],
      correctIndex: 0,
      explanation: 'In Victorian Britain, postal workers wore red tunics and were nicknamed "robins," so artists put cheerful robins carrying envelopes on Christmas cards!',
    },
    riddle: {
      prompt: 'My leaves are glossy green with prickly points, and my winter berries glow bright scarlet red. What plant am I?',
      answer: 'Holly!',
    },
    funFact: {
      title: 'Robins Sing All Winter Long',
      detail: 'Unlike many garden songbirds that go quiet in cold months, European robins sing crisp, cheerful melodies right through frosty December mornings.',
    },
  },
  {
    day: 14,
    themeTitle: 'Snow Globe Wonder',
    motif: '🔮',
    joke: {
      setup: 'What do snowmen keep their money in?',
      punchline: 'A snow bank!',
    },
    trivia: {
      question: 'What was the very first snow globe invented by accident while trying to build?',
      options: ['A brighter glass lamp', 'A pocket compass', 'A miniature aquarium'],
      correctIndex: 0,
      explanation: 'In 1900, Austrian inventor Erwin Perzy tried putting white flakes in a water-filled glass sphere to bounce light—and created a tiny snowfall instead!',
    },
    riddle: {
      prompt: 'Turn me upside down and a blizzard begins inside my tiny glass village, yet your hands stay completely dry. What am I?',
      answer: 'A snow globe!',
    },
    funFact: {
      title: 'Why Snow Falls Slowly Inside',
      detail: 'Snow globes are filled with a mix of water and clear glycerin so the miniature snow drifts lazily down instead of sinking instantly!',
    },
  },
  {
    day: 15,
    themeTitle: 'Polar Bear Tracks',
    motif: '🐻‍❄️',
    joke: {
      setup: 'What do polar bears eat for lunch?',
      punchline: 'Ice-burgers!',
    },
    trivia: {
      question: 'What colour is a polar bear’s actual skin underneath its white-looking fur?',
      options: ['Pink', 'Black', 'Silver'],
      correctIndex: 1,
      explanation: 'Polar bears have black skin to soak up warmth from the Arctic sun, and their fur is actually hollow and transparent!',
    },
    riddle: {
      prompt: 'My paws are as wide as dinner plates to walk on deep snow, and I can swim through icy Arctic seas without shivering. What am I?',
      answer: 'A polar bear!',
    },
    funFact: {
      title: 'Super Sniffer in the Snow',
      detail: 'A polar bear’s sense of smell is so extraordinary it can sniff out a seal resting beneath three feet of solid snow and ice from nearly a mile away.',
    },
  },
  {
    day: 16,
    themeTitle: 'Twinkling Fairy Lights',
    motif: '✨',
    joke: {
      setup: 'What did the Christmas light say to the dark winter night?',
      punchline: 'Don’t worry, I’ll brighten your day!',
    },
    trivia: {
      question: 'Before electric Christmas lights were invented in 1882, how did people light up Christmas trees?',
      options: ['Tiny glowing lanterns', 'Small real candles clipped to branches', 'Reflective silver mirrors'],
      correctIndex: 1,
      explanation: 'Families carefully clipped miniature wax candles to tree branches and kept a bucket of water nearby—electric fairy lights made trees far safer!',
    },
    riddle: {
      prompt: 'I stay tucked in a box all year, somehow get myself into knots, and turn every dark room into magic once you plug me in. What am I?',
      answer: 'A string of Christmas lights!',
    },
    funFact: {
      title: 'The Very First Electric Tree',
      detail: 'Edward H. Johnson—a friend of Thomas Edison—hand-wired 80 red, white, and blue glass bulbs onto a rotating Christmas tree in New York in 1882!',
    },
  },
  {
    day: 17,
    themeTitle: 'Snowball Sledding Hill',
    motif: '🛷',
    joke: {
      setup: 'Where does a snowman go to dance?',
      punchline: 'To the snowball!',
    },
    trivia: {
      question: 'Which kind of snow is best for packing into snowmen and snowballs?',
      options: ['Slightly damp snow near freezing', 'Ultra-dry freezing powder', 'Solid sheet ice'],
      correctIndex: 0,
      explanation: 'When snow is close to 0°C (32°F), a microscopic film of liquid water helps the crystals bond together tightly when you press them!',
    },
    riddle: {
      prompt: 'Carry me up the snowy hill and I feel light as a feather, sit on top of me and I zoom all the way down. What am I?',
      answer: 'A sled (or toboggan)!',
    },
    funFact: {
      title: 'Snow Sounds Quiet for a Reason',
      detail: 'Freshly fallen snow is full of tiny pockets of trapped air that absorb sound waves—that is why the whole world feels magically hushed after a snowstorm.',
    },
  },
  {
    day: 18,
    themeTitle: 'Festive Stockings by the Fire',
    motif: '🧦',
    joke: {
      setup: 'What do you call Santa when he takes a quick nap?',
      punchline: 'Santa Pause!',
    },
    trivia: {
      question: 'Which fruit was traditionally tucked into the toe of a Christmas stocking as a special treat?',
      options: ['A tangerine or orange', 'A pineapple', 'A green kiwi'],
      correctIndex: 0,
      explanation: 'Long ago, sweet winter oranges were rare treasures in chilly northern winters, and they also symbolized golden coins left by St. Nicholas!',
    },
    riddle: {
      prompt: 'I look like a giant woollen sock, I never go on your feet, and I wait eagerly by the fireplace on Christmas Eve. What am I?',
      answer: 'A Christmas stocking!',
    },
    funFact: {
      title: 'Why Stockings Hang on the Mantle',
      detail: 'Legend says three sisters hung their freshly washed socks by the fireplace to dry—and woke up to find gold coins tucked neatly inside the toes!',
    },
  },
  {
    day: 19,
    themeTitle: 'Mince Pies & Sweet Treats',
    motif: '🥧',
    joke: {
      setup: 'What is Santa’s favourite snack on a chilly night?',
      punchline: 'Crisp Kringle chips and milk!',
    },
    trivia: {
      question: 'In the UK and Australia, what classic treat do many children leave out for Santa alongside a carrot for Rudolph?',
      options: ['A mince pie', 'A bowl of soup', 'A blueberry muffin'],
      correctIndex: 0,
      explanation: 'Warm mince pies (filled with sweet spiced fruit) are a beloved Christmas Eve tradition for Santa across the UK!',
    },
    riddle: {
      prompt: 'I have a flaky golden crust with a tiny pastry star on top, and inside I am packed with sweet spiced raisins and apples. What am I?',
      answer: 'A mince pie!',
    },
    funFact: {
      title: 'Holiday Treats Around the World',
      detail: 'Kids in Sweden leave rice pudding for Santa, children in Ireland leave mince pies, and families in Denmark set out a bowl of sweet porridge for the house elf (Nisse)!',
    },
  },
  {
    day: 20,
    themeTitle: 'Christmas Crackers & Crowns',
    motif: '👑',
    joke: {
      setup: 'Why don’t you ever see Santa in the hospital?',
      punchline: 'Because he has private elf care!',
    },
    trivia: {
      question: 'Who invented the snapping Christmas cracker in London in the 1840s?',
      options: ['A sweet-maker named Tom Smith', 'A clockmaker named Charles', 'A royal baker named Arthur'],
      correctIndex: 0,
      explanation: 'Tom Smith wrapped French bonbons in twisty paper and added a harmless snapping strip inspired by crackling logs in his fireplace!',
    },
    riddle: {
      prompt: 'Pull my two ends with a friend and I go POP—leaving behind a silly joke, a tiny toy, and a paper crown. What am I?',
      answer: 'A Christmas cracker!',
    },
    funFact: {
      title: 'Why We Wear Paper Crowns',
      detail: 'The colourful tissue-paper crowns inside Christmas crackers trace back to ancient winter feasts where everyone at the table got to feel like royalty for the day.',
    },
  },
  {
    day: 21,
    themeTitle: 'Winter Solstice Night',
    motif: '🌙',
    joke: {
      setup: 'What do you call an old snowman?',
      punchline: 'Water!',
    },
    trivia: {
      question: 'What special event happens in the Northern Hemisphere around December 21st every year?',
      options: ['The shortest day and longest night of the year', 'The longest sunny day of the year', 'The first day of spring'],
      correctIndex: 0,
      explanation: 'December 21st is the Winter Solstice! After this night, every single day slowly gets a little bit brighter and longer.',
    },
    riddle: {
      prompt: 'I shine silvery bright over snowy rooftops, change shape from a crescent to a circle, and guide Santa’s sleigh across the sky. What am I?',
      answer: 'The Moon!',
    },
    funFact: {
      title: 'The Longest Star-Gazing Night',
      detail: 'In northern towns near the Arctic Circle, winter nights are so long that the cozy village lights and shimmering auroras shine right through the afternoon!',
    },
  },
  {
    day: 22,
    themeTitle: 'Wrapping Paper & Ribbons',
    motif: '🎁',
    joke: {
      setup: 'What kind of motorbike does Santa ride when there’s no snow?',
      punchline: 'A Holly Davidson!',
    },
    trivia: {
      question: 'How did modern printed Christmas wrapping paper first get started in 1917?',
      options: ['A stationery store sold fancy envelope liners when tissue ran out', 'An artist painted newspaper with gold paint', 'Elves mailed rolls from Finland'],
      correctIndex: 0,
      explanation: 'When the Hall brothers ran out of plain red and green tissue paper at Christmas, they put patterned French envelope liners on display—and they sold out immediately!',
    },
    riddle: {
      prompt: 'I am tied in a neat bow on top of a box, yet the happier you are to see me, the faster you untie me. What am I?',
      answer: 'A gift ribbon!',
    },
    funFact: {
      title: 'Furoshiki Cloth Wrapping',
      detail: 'In Japan, families have wrapped gifts for centuries using reusable square patterned cloths called furoshiki, tied into clever decorative knots.',
    },
  },
  {
    day: 23,
    themeTitle: 'Sleigh Polish & Chimney Check',
    motif: '🛷',
    joke: {
      setup: 'What falls down the chimney with a big smile and a sack of toys?',
      punchline: 'Santa Claus—on a soot-case adventure!',
    },
    trivia: {
      question: 'In the classic poem "A Visit from St. Nicholas," how many reindeer pull Santa’s sleigh?',
      options: ['Six reindeer', 'Eight reindeer', 'Ten reindeer'],
      correctIndex: 1,
      explanation: 'The 1823 poem named eight reindeer: Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner, and Blitzen—and Rudolph joined as the ninth over a century later!',
    },
    riddle: {
      prompt: 'I sit tall on the roof, let cozy wood smoke float up into the stars, and serve as Santa’s secret doorway. What am I?',
      answer: 'A chimney!',
    },
    funFact: {
      title: 'Time Zones Give Santa Extra Hours!',
      detail: 'Because Earth spins across different time zones, flying from east to west gives Santa roughly 31 hours of Christmas Eve night to visit families around the globe!',
    },
  },
  {
    day: 24,
    themeTitle: 'Christmas Eve Magic',
    motif: '🎅',
    joke: {
      setup: 'Why does Santa always enter through the chimney?',
      punchline: 'Because it "soots" him!',
    },
    trivia: {
      question: 'What famous aerospace organization tracks Santa’s sleigh live across the globe every Christmas Eve?',
      options: ['NORAD', 'The Ocean Club', 'The Alpine Express'],
      correctIndex: 0,
      explanation: 'Since 1955, NORAD volunteers have tracked Santa’s journey across every continent using radar, satellites, and Rudolph’s glowing nose!',
    },
    riddle: {
      prompt: 'Tonight I travel across every snowy rooftop in a red velvet coat, leaving smiles and surprises before sunrise. Tomorrow is the big day! Who am I?',
      answer: 'Father Christmas / Santa Claus!',
    },
    funFact: {
      title: 'Merry Christmas Around the World!',
      detail: 'Whether you hear "Merry Christmas," "Joyeux Noël," "Feliz Navidad," "Frohe Weihnachten," or "God Jul," families everywhere share the same joyful sparkle tonight. Happy Christmas Eve!',
    },
  },
];
