export interface Fact {
  id: string;
  /** Two facts about the same topic never come in one game. */
  topic: string;
  text: string;
  percent: number;
  source: string;
  /** Where the number was seen. Facts without one are a calculation, which is the source. */
  url?: string;
  /** The same as a statement, for the last round. */
  short?: string;
  /** Not for a junior expert. */
  hard?: boolean;
}

type Row = [percent: number, text: string, short?: string];
interface Origin { topic: string; source: string; url: string; hard?: boolean }

/** Rounded to whole numbers. Every number was read on the page itself or in a search result of it. */
const seen = (origin: Origin, rows: Row[]): Fact[] => rows.map(([percent, text, short]) => ({ ...origin, id: text, text, percent, short }));
const wiki = (topic: string, page: string, rows: Row[], hard?: boolean) =>
  seen({ topic, source: `Wikipedia, ${decodeURIComponent(page).replace(/_/g, ' ')}`, url: `https://en.wikipedia.org/wiki/${page}`, hard }, rows);
const exact = (topic: string, sum: [part: number, whole: number, of: string], text: string, short?: string, hard?: boolean): Fact =>
  ({ id: text, topic, text, short, hard, percent: Math.round((sum[0] / sum[1]) * 100), source: `Exact: ${sum[0]} of ${sum[1]} ${sum[2]}` });
const yougov = (topic: string, page: string, source: string, rows: Row[]) => seen({ topic, source, url: `https://yougov.com/${page}` }, rows);

export const WORLD: Fact[] = [
  ...wiki('ocean', 'Ocean', [
    [71, 'What percentage of the surface of the Earth is covered by the ocean?', 'The surface of the Earth that is ocean'],
    [47, 'What percentage of the surface of all the oceans belongs to the Pacific Ocean?', 'Ocean surface that is the Pacific'],
    [97, 'What percentage of all the water on Earth is in the ocean?', 'Water on Earth that is in the ocean'],
    [4, 'What percentage of the surface of all the oceans belongs to the Arctic Ocean?', 'Ocean surface that is the Arctic Ocean'],
  ]),
  ...wiki('continent', 'Continent', [
    [30, 'What percentage of all the land on Earth is in Asia?', 'Land on Earth that is in Asia'],
    [20, 'What percentage of all the land on Earth is in Africa?', 'Land on Earth that is in Africa'],
    [12, 'What percentage of all the land on Earth is in South America?'],
    [7, 'What percentage of all the land on Earth is in Europe?', 'Land on Earth that is in Europe'],
    [59, 'What percentage of all the people in the world lived in Asia in 2021?', 'People who lived in Asia in 2021'],
    [18, 'What percentage of all the people in the world lived in Africa in 2021?'],
  ]),
  ...wiki('freshwater', 'Water_distribution_on_Earth', [
    [69, 'What percentage of the fresh water on Earth is frozen in glaciers and ice sheets?', 'Fresh water that is frozen in glaciers and ice sheets'],
    [30, 'What percentage of the fresh water on Earth is hidden under the ground?'],
  ]),
  ...wiki('greenland', 'Greenland_ice_sheet', [[80, 'What percentage of Greenland is covered by its ice sheet?', 'Greenland that is under an ice sheet']]),
  ...wiki('netherlands', 'Netherlands', [
    [26, 'What percentage of the Netherlands lies below the level of the sea?', 'The Netherlands that is below sea level'],
    [18, 'What percentage of the area of the Netherlands is water?'],
  ]),
  ...wiki('landlocked', 'Landlocked_country', [
    [10, 'What percentage of the land in the world belongs to countries without a coast?'],
    [6, 'What percentage of the people in the world live in a country without a coast?', 'People living in countries without a coast'],
  ], true),
  ...wiki('traffic', 'Left-_and_right-hand_traffic', [
    [28, 'What percentage of the countries in the world drive on the left side of the road?', 'Countries that drive on the left'],
  ]),
  ...wiki('forest', 'List_of_countries_by_forest_area', [
    [74, 'What percentage of the land in Finland was covered by forest in 2022?', 'Finland that is forest'],
    [68, 'What percentage of the land in Japan was covered by forest in 2022?', 'Japan that is forest'],
    [59, 'What percentage of the land in Brazil was covered by forest in 2022?', 'Brazil that is forest'],
    [13, 'What percentage of the land in the United Kingdom was covered by forest in 2022?', 'The United Kingdom that is forest'],
    [1, 'What percentage of the land in Iceland was covered by forest in 2022?', 'Iceland that is forest'],
    [31, 'What percentage of all the land in the world was covered by forest in 2022?', 'Land in the world that is forest'],
  ]),
  ...wiki('air', 'Atmosphere_of_Earth', [
    [78, 'What percentage of the dry air around us is nitrogen?', 'Dry air that is nitrogen'],
    [21, 'What percentage of the dry air around us is oxygen?', 'Dry air that is oxygen'],
  ]),
  ...wiki('sun', 'Sun', [
    [73, 'What percentage of the mass of the Sun is hydrogen?'],
    [25, 'What percentage of the mass of the Sun is helium?'],
  ], true),
  ...wiki('moon', 'Libration', [
    [59, 'The Moon wobbles a little. What percentage of its surface can be seen from Earth over time?', 'The Moon that can be seen from Earth over time'],
  ]),
  ...wiki('crust', "Abundance_of_elements_in_Earth%27s_crust", [
    [46, 'What percentage of the mass of the crust of the Earth is oxygen?'],
    [28, 'What percentage of the mass of the crust of the Earth is silicon, the stuff in sand and computer chips?'],
    [8, 'What percentage of the mass of the crust of the Earth is aluminium?'],
  ], true),
  ...wiki('body', 'Composition_of_the_human_body', [
    [65, 'What percentage of the weight of a human body is oxygen?', 'The weight of a human body that is oxygen'],
    [62, 'What percentage of the atoms in a human body are hydrogen?'],
  ]),
  ...wiki('hands', 'Handedness', [[10, 'About what percentage of the people in the world are left-handed?', 'People who are left-handed, roughly']]),
  ...wiki('eyes', 'Eye_color', [
    [79, 'About what percentage of the people in the world have brown eyes?', 'People with brown eyes, roughly'],
    [2, 'About what percentage of the people in the world have green eyes?', 'People with green eyes, roughly'],
  ]),
  ...wiki('beetle', 'Beetle', [[25, 'What percentage of all known animal species are beetles?', 'Known animal species that are beetles']]),
  ...wiki('mammals', 'Mammal', [
    [22, 'What percentage of all mammal species are bats?', 'Mammal species that are bats'],
    [8, 'What percentage of all mammal species are primates, such as monkeys, apes and us?'],
  ]),
  ...wiki('animal sleep', 'Sleep_in_animals', [
    [8, 'What percentage of the day does a horse sleep?', 'The day that a horse sleeps'],
    [17, 'What percentage of the day does a cow sleep?', 'The day that a cow sleeps'],
    [35, 'What percentage of the day does a rabbit sleep?', 'The day that a rabbit sleeps'],
    [42, 'What percentage of the day does a dog sleep?', 'The day that a dog sleeps'],
    [52, 'What percentage of the day does a cat sleep?', 'The day that a cat sleeps'],
    [56, 'What percentage of the day does a lion sleep?', 'The day that a lion sleeps'],
    [58, 'What percentage of the day does a platypus sleep?', 'The day that a platypus sleeps'],
    [66, 'What percentage of the day does a tiger sleep?', 'The day that a tiger sleeps'],
    [83, 'What percentage of the day does a little brown bat sleep?', 'The day that a little brown bat sleeps'],
  ]),
  ...wiki('letters', 'Letter_frequency', [
    [13, 'In ordinary English texts, what percentage of all the letters are the letter E?', 'Letters in English texts that are an E'],
    [9, 'In ordinary English texts, what percentage of all the letters are the letter T?'],
  ]),
  ...seen({ topic: 'water in food', source: 'The Engineering ToolBox', url: 'https://www.engineeringtoolbox.com/water-content-d_131.html' }, [
    [96, 'What percentage of a cucumber is water?', 'A cucumber that is water'],
    [74, 'What percentage of a banana is water?', 'A banana that is water'],
    [84, 'What percentage of an apple is water?', 'An apple that is water'],
    [79, 'What percentage of a raw potato is water?', 'A raw potato that is water'],
    [87, 'What percentage of a carrot is water?', 'A carrot that is water'],
    [91, 'What percentage of broccoli is water?', 'Broccoli that is water'],
  ]),
  ...seen({ topic: 'flags', source: 'Flags of the World, 2000', url: 'https://crwflags.com/FOTW/FLAGS/xf-csts.html' }, [
    [77, 'In a count of 192 national flags in the year 2000, what percentage had red in them?', 'National flags with red in them (2000)'],
    [53, 'In a count of 192 national flags in the year 2000, what percentage had blue in them?', 'National flags with blue in them (2000)'],
    [45, 'In a count of 192 national flags in the year 2000, what percentage had green in them?', 'National flags with green in them (2000)'],
    [31, 'In a count of 192 national flags in the year 2000, what percentage had black in them?'],
    [5, 'In a count of 192 national flags in the year 2000, what percentage had orange in them?', 'National flags with orange in them (2000)'],
    [40, 'In a count of 192 national flags in the year 2000, what percentage had exactly three colours?'],
  ]),
  ...wiki('scrabble', 'Scrabble_letter_distributions', [
    [42, 'What percentage of the tiles in an English Scrabble game are the vowels A, E, I, O or U?', 'Scrabble tiles that are vowels'],
    [12, 'What percentage of the tiles in an English Scrabble game are the letter E?'],
  ]),
  ...wiki('monopoly', 'Monopoly_(game)', [
    [55, 'What percentage of the spaces on a Monopoly board are streets that you can build on?', 'Monopoly spaces that are streets'],
    [15, 'What percentage of the spaces on a Monopoly board are Chance or Community Chest?'],
  ]),
  ...wiki('elements', 'Periodic_table', [[80, 'What percentage of the 118 known chemical elements can be found in nature?']], true),

  ...yougov('uk sleep', 'en-gb/articles/42963-yougov-sleep-study-part-two-sleep-habits', 'YouGov, Britain, 2022', [
    [19, 'In a 2022 survey of British adults, what percentage said that they often snore?', 'British adults who often snore (2022)'],
    [47, 'In a 2022 survey of British adults, what percentage said that they sleep in pyjamas?', 'British adults who sleep in pyjamas (2022)'],
    [8, 'In a 2022 survey of British adults, what percentage said that they sleep with three or more pillows?'],
    [50, 'In a 2022 survey of British adults, what percentage said that they sleep on their side?'],
    [7, 'In a 2022 survey of British adults, what percentage said that they sleep on their back?', 'British adults who sleep on their back (2022)'],
    [44, 'In a 2022 survey of British adults, what percentage found it hard to fall asleep in a bed that is not their own?'],
    [3, 'In a 2022 survey of British adults, what percentage said that they rock themselves to sleep?', 'British adults who rock themselves to sleep (2022)'],
  ]),
  ...yougov('hygiene', 'en-gb/articles/52009-how-clean-are-brits-new-yougov-survey-reveals-hygiene-habits', 'YouGov, UK, 2025', [
    [72, 'In a 2025 survey of UK adults, what percentage said that they brush their teeth more than once a day?', 'UK adults who brush their teeth twice a day or more (2025)'],
    [46, 'In a 2025 survey of UK adults, what percentage said that they shower or have a bath every day?', 'UK adults who shower or bathe daily (2025)'],
    [36, 'In a 2025 survey of UK adults, what percentage said that they always wash their hands before they eat?'],
    [14, 'In a 2025 survey of UK adults, what percentage said that they clean their phone and other screens every day?', 'UK adults who clean their screens daily (2025)'],
  ]),
  ...yougov('us pets', 'en-us/articles/42697-dogs-cats-pets-meaningful-role-lives-americans', 'YouGov, USA, 2022', [
    [57, 'In a 2022 survey of Americans with a dog or cat, what percentage said that they buy holiday presents for it?', 'US dog and cat owners who buy it presents (2022)'],
    [40, 'In a 2022 survey of Americans with a dog or cat, what percentage said that they celebrate its birthday?', 'US owners who celebrate their pet\'s birthday (2022)'],
    [25, 'In a 2022 survey of American pet owners, what percentage said that they dress up their pet?'],
    [14, 'In a 2022 survey of American cat owners, what percentage said that they are the servant of their cat?', 'US cat owners who are the servant of their cat (2022)'],
    [10, 'In a 2022 survey of American pet owners, what percentage said that the pets are in charge at home?'],
  ]),
  ...yougov('us dogs', 'en-us/articles/51499-most-dog-and-cat-owners-say-their-pets-know-them-well', 'YouGov, USA, 2025', [
    [86, 'In a 2025 survey of American adults, what percentage had owned a dog at some time in their life?', 'US adults who have ever owned a dog (2025)'],
    [66, 'In a 2025 survey of American adults, what percentage had owned a cat at some time in their life?', 'US adults who have ever owned a cat (2025)'],
    [46, 'In a 2025 survey of American dog owners, what percentage called their dog their best friend?'],
    [22, 'In a 2025 survey of American dog owners, what percentage said that the dog knows them better than friends and family do?'],
    [10, 'In a 2025 survey of American dog owners, what percentage had given a party for their dog?', 'US dog owners who gave their dog a party (2025)'],
  ]),
  ...seen({
    topic: 'pet family', source: 'Pew Research Center, USA, 2023',
    url: 'https://www.pewresearch.org/short-reads/2023/07/07/about-half-us-of-pet-owners-say-their-pets-are-as-much-a-part-of-their-family-as-a-human-member/',
  }, [
    [62, 'In a 2023 survey of American adults, what percentage said that they own a pet?', 'US adults who own a pet (2023)'],
    [51, 'In a 2023 survey of American pet owners, what percentage said that a pet is as much part of the family as a human?'],
  ]),
  ...yougov('superstition', 'en-us/articles/42425-which-superstitions-are-americans-most-likely-beli', 'YouGov, USA, 2022', [
    [28, 'In a 2022 survey of American adults, what percentage believed that a wish on birthday candles brings good luck?', 'US adults who believe in birthday candle wishes (2022)'],
    [21, 'In a 2022 survey of American adults, what percentage believed that walking under a ladder brings bad luck?'],
    [64, 'In a 2022 survey of American adults, what percentage never carry a lucky charm?'],
  ]),
  ...yougov('paper', 'en-us/articles/45245-toilet-talk-polling-americans-potty-preferences', 'YouGov, USA, 2022', [
    [57, 'In a 2022 survey of American adults, what percentage hang the toilet paper so that it comes over the top of the roll?'],
    [18, 'In a 2022 survey of American adults, what percentage had dropped a phone in the toilet?', 'US adults who dropped a phone in the toilet (2022)'],
  ]),
  ...yougov('animal fight', 'en-us/articles/35852-lions-and-tigers-and-bears-what-animal-would-win-f', 'YouGov, USA, 2021', [
    [72, 'In a 2021 survey of American adults, what percentage thought that they could beat a rat in a fight, without weapons?', 'US adults who think they could beat a rat (2021)'],
    [61, 'In a 2021 survey of American adults, what percentage thought that they could beat a goose in a fight, without weapons?', 'US adults who think they could beat a goose (2021)'],
    [23, 'In a 2021 survey of American adults, what percentage thought that they could beat a large dog in a fight, without weapons?'],
    [6, 'In a 2021 survey of American adults, what percentage thought that they could beat a grizzly bear in a fight, without weapons?', 'US adults who think they could beat a grizzly bear (2021)'],
  ]),
  ...yougov('uk pizza', 'en-gb/articles/17714-does-pineapple-belong-pizza', 'YouGov, Britain, 2017', [
    [84, 'In a 2017 survey of British adults, what percentage said that they like pizza?', 'British adults who like pizza (2017)'],
    [53, 'In a 2017 survey of British adults, what percentage said that they like pineapple on a pizza?', 'British adults who like pineapple on pizza (2017)'],
    [65, 'In a 2017 survey of British adults, what percentage said that they like mushrooms on a pizza?'],
    [22, 'In a 2017 survey of British adults, what percentage said that they like tuna on a pizza?', 'British adults who like tuna on pizza (2017)'],
  ]),
  ...yougov('us pizza', 'en-us/articles/45715-americans-favorite-pizza-topping-pepperoni-poll', 'YouGov, USA, 2023', [
    [79, 'In a 2023 survey of American adults, what percentage said that they eat the crust of a pizza?', 'US adults who eat the pizza crust (2023)'],
    [11, 'In a 2023 survey of American adults, what percentage said that they eat pizza with a knife and fork?', 'US adults who eat pizza with knife and fork (2023)'],
    [42, 'In a 2023 survey of American adults, what percentage said that they hate anchovies on a pizza?'],
  ]),
  ...yougov('food fights', 'en-us/articles/53202-accounting-for-taste-12-food-fights-that-split-americans', 'YouGov, USA, 2025', [
    [40, 'In a 2025 survey of American adults, what percentage said that a hot dog is a sandwich?', 'US adults who call a hot dog a sandwich (2025)'],
    [73, 'In a 2025 survey of American adults, what percentage said that a hamburger is a sandwich?', 'US adults who call a hamburger a sandwich (2025)'],
    [49, 'In a 2025 survey of American adults, what percentage said that they cut a sandwich diagonally?'],
    [32, 'In a 2025 survey of American adults, what percentage said that they like ketchup on eggs?', 'US adults who like ketchup on eggs (2025)'],
    [4, 'In a 2025 survey of American adults, what percentage said that the milk goes into the bowl before the cereal?', 'US adults who pour milk before cereal (2025)'],
  ]),
  ...yougov('ice cream', 'en-us/articles/43178-americas-favorite-ice-cream-vanilla-chocolate', 'YouGov, USA, 2022', [
    [59, 'In a 2022 survey of American adults, what percentage said that they like vanilla ice cream?', 'US adults who like vanilla ice cream (2022)'],
    [43, 'In a 2022 survey of American adults, what percentage said that they like strawberry ice cream?'],
    [74, 'In a 2022 survey of American adults, what percentage said that they eat ice cream all year round?', 'US adults who eat ice cream all year (2022)'],
    [14, 'In a 2022 survey of American adults, what percentage wanted no toppings at all on their ice cream?'],
  ]),
  ...yougov('ice cream truck', 'en-us/articles/43340-americans-favorite-sweet-treats-ice-cream-truck', 'YouGov, USA, 2022', [
    [81, 'In a 2022 survey of American adults, what percentage said that they would recognise the song of an ice cream truck?', 'US adults who know the ice cream truck song (2022)'],
  ]),
  ...yougov('tea', 'en-gb/articles/21255-should-milk-go-cup-tea-first-or-last', 'YouGov, Britain, 2018', [
    [20, 'In a 2018 survey of British adults, what percentage said that the milk goes into the cup before the tea?', 'British adults who pour milk before tea (2018)'],
    [58, 'In a 2018 survey of British adults, what percentage said that they drink tea every day?', 'British adults who drink tea daily (2018)'],
    [11, 'In a 2018 survey of British adults, what percentage said that they drink more than five cups of tea a day?'],
    [22, 'In a 2018 survey of British adults, what percentage said that they never drink tea?'],
  ]),
  ...yougov('fridge', 'en-gb/articles/12554-refrigeration-debate', 'YouGov, Britain, 2015', [
    [53, 'In a 2015 survey of British adults, what percentage said that ketchup belongs in the fridge?', 'British adults who keep ketchup in the fridge (2015)'],
    [71, 'In a 2015 survey of British adults, what percentage said that tomatoes belong in the fridge?', 'British adults who keep tomatoes in the fridge (2015)'],
    [46, 'In a 2015 survey of British adults, what percentage said that eggs belong in the fridge?'],
  ]),
  ...yougov('sharing food', 'en-gb/articles/41669-part-four-food-practices', 'YouGov, Britain, 2022', [
    [40, 'In a 2022 survey of British adults, what percentage called themselves a fussy eater?', 'British adults who are fussy eaters (2022)'],
    [58, 'In a 2022 survey of British adults, what percentage were happy to share the food on their plate?'],
    [7, 'In a 2022 survey of British adults, what percentage would flatly refuse to share the food on their plate?', 'British adults who refuse to share their food (2022)'],
  ]),
  ...yougov('uk superpower', 'en-gb/articles/52005-what-superpower-would-britons-pick', 'YouGov, Britain, 2025', [
    [19, 'In a 2025 survey, British adults chose one superpower. What percentage picked being invisible?', 'British adults who would choose to be invisible (2025)'],
    [15, 'In a 2025 survey, British adults chose one superpower. What percentage picked flying?'],
  ]),
  ...seen({
    topic: 'us superpower', source: 'Marist Poll, USA, 2011',
    url: 'https://maristpoll.marist.edu/polls/28-holy-super-powers-batman-mind-reading-and-time-travel-top-list/',
  }, [
    [28, 'In a 2011 survey, Americans chose one superpower. What percentage picked reading minds?', 'Americans who would choose to read minds (2011)'],
    [10, 'In a 2011 survey, Americans chose one superpower. What percentage picked being invisible?'],
  ]),
  ...yougov('uk fears', 'en-gb/articles/45297-what-do-britons-say-they-have-phobia', 'YouGov, Britain, 2023', [
    [52, 'In a 2023 survey of British adults, what percentage had at least some fear of heights?', 'British adults with some fear of heights (2023)'],
    [49, 'In a 2023 survey of British adults, what percentage had at least some fear of speaking in front of people?'],
    [42, 'In a 2023 survey of British adults, what percentage had at least some fear of snakes?', 'British adults with some fear of snakes (2023)'],
  ]),
  ...yougov('uk christmas', 'en-gb/articles/53587-the-yougov-big-survey-on-christmas', 'YouGov, Britain, 2025', [
    [89, 'In a 2025 survey of British adults, what percentage said that they celebrate Christmas?', 'British adults who celebrate Christmas (2025)'],
    [24, 'In a 2025 survey of British adults, what percentage began buying Christmas presents before November?', 'British adults who bought presents before November (2025)'],
    [41, 'In a 2025 survey of British adults, what percentage planned to eat Christmas pudding?'],
  ]),
  ...yougov('us christmas', 'en-us/articles/53715-all-i-want-for-christmas-is-data-on-americans-holiday-traditions-trees-and-travel-plans', 'YouGov, USA, 2025', [
    [54, 'In a 2025 survey of American adults, what percentage liked a surprise present better than one they asked for?', 'US adults who prefer a surprise present (2025)'],
  ]),
  ...yougov('supernatural', 'en-gb/articles/52619-ghosts-magic-do-britons-believe-in-the-supernatural', 'YouGov, Britain, 2025', [
    [38, 'In a 2025 survey of British adults, what percentage said that ghosts could be real?', 'British adults who think ghosts could be real (2025)'],
    [12, 'In a 2025 survey of British adults, what percentage said that the Loch Ness Monster could be real?', 'British adults who think Nessie could be real (2025)'],
    [19, 'In a 2025 survey of British adults, what percentage said that magic could be real?'],
  ]),
  ...yougov('making beds', 'en-us/articles/20099-third-americans-habitually-make-their-beds', 'YouGov, USA, 2018', [
    [37, 'In a 2018 survey of American adults, what percentage said that they always make their bed?', 'US adults who always make their bed (2018)'],
    [7, 'In a 2018 survey of American adults, what percentage said that they never make their bed?'],
  ]),
  ...yougov('survival', 'en-us/articles/55094-men-are-more-likely-than-women-to-say-they-could-survive-in-the-wilderness-escape-from-a-sinking-car-and-navigate-using-the-stars', 'YouGov, USA, 2026', [
    [33, 'In a 2026 survey of American adults, what percentage thought that they could survive a week alone in the wilderness?', 'US adults who could survive a week in the wild, they say (2026)'],
    [38, 'In a 2026 survey of American adults, what percentage thought that they could do the job of a random stranger for a day?'],
  ]),
  ...seen({
    topic: 'skills', source: 'Pew Research Center, USA, 2025',
    url: 'https://www.pewresearch.org/short-reads/2025/10/10/navigate-with-a-compass-fix-a-car-engine-what-americans-say-they-can-and-cant-do/',
  }, [
    [76, 'In a 2025 survey of American adults, what percentage said that they could probably find their way with a compass?', 'US adults who can use a compass, they say (2025)'],
    [29, 'In a 2025 survey of American adults, what percentage said that they could probably fix a problem with a car engine?', 'US adults who could fix a car engine, they say (2025)'],
  ]),
  ...seen({
    topic: 'books', source: 'Pew Research Center, USA, 2025',
    url: 'https://www.pewresearch.org/short-reads/2026/04/09/americans-still-opt-for-print-books-over-digital-or-audio-versions-few-are-in-book-clubs/',
  }, [
    [75, 'In a 2025 survey of American adults, what percentage had read at least part of a book in the past year?', 'US adults who read a book in the past year (2025)'],
    [26, 'In a 2025 survey of American adults, what percentage had listened to an audiobook in the past year?'],
    [7, 'In a 2025 survey of American adults, what percentage were in a book club?', 'US adults in a book club (2025)'],
  ]),
  ...yougov('dreams', 'en-us/articles/44813-what-do-americans-dream-about-yougov-poll', 'YouGov, USA, 2022', [
    [67, 'In a 2022 survey of American adults, what percentage had dreamed that they were being chased?', 'US adults who dreamed of being chased (2022)'],
    [27, 'In a 2022 survey of American adults, what percentage had dreamed that their teeth fell out?', 'US adults who dreamed that their teeth fell out (2022)'],
  ]),
  ...yougov('board games', 'en-us/articles/54943-what-americans-think-about-board-games', 'YouGov, USA, 2026', [
    [13, 'In a 2026 survey of American adults, what percentage said that winning a board game is very important to them?', 'US adults who find winning very important (2026)'],
    [53, 'In a 2026 survey of American adults, what percentage had played Monopoly many times?'],
    [5, 'In a 2026 survey of American adults, what percentage had never played Monopoly?', 'US adults who never played Monopoly (2026)'],
  ]),
  ...yougov('cheating', 'en-us/articles/30330-games-luck-or-skill-poll', 'YouGov, USA, 2020', [
    [20, 'In a 2020 survey of American adults, what percentage admitted that they cheat at board games at least sometimes?', 'US adults who sometimes cheat at board games (2020)'],
    [31, 'In a 2020 survey of American adults, what percentage had stopped playing a board game because they were going to lose?'],
  ]),
  ...yougov('sandwiches', 'en-gb/articles/18207-great-sandwich-debate-rectangles-or-triangles', 'YouGov, Britain, 2017', [
    [60, 'In a survey of British people published in 2017, what percentage liked their sandwiches cut into rectangles?', 'British people who want rectangular sandwiches (2017)'],
    [4, 'In a survey of British people published in 2017, what percentage cut the crusts off their sandwiches?', 'British people who cut the crusts off (2017)'],
  ]),
  ...yougov('british food', 'en-gb/articles/23758-classic-british-cuisine-ranked-britons', 'YouGov, Britain, 2019', [
    [85, 'In a survey published in 2019, British people rated the food they had tried. What percentage liked Yorkshire pudding?', 'British people who like Yorkshire pudding (2019)'],
    [6, 'In a survey published in 2019, British people rated the food they had tried. What percentage liked jellied eels?', 'British people who like jellied eels (2019)'],
  ]),
  ...yougov('car music', 'en-us/articles/48782-how-americans-feel-about-walking-driving-and-other-transit', 'YouGov, USA, 2023', [
    [72, 'In a 2023 survey of American adults, what percentage said that they listen to music when they drive?', 'US adults who play music when they drive (2023)'],
  ]),

  exact('alphabet', [5, 26, 'letters'], 'What percentage of the letters in the alphabet are vowels, if we do not count the Y?', 'The alphabet that is vowels, without the Y'),
  exact('week', [2, 7, 'days'], 'What percentage of the week is the weekend?', 'The week that is weekend'),
  exact('week', [3, 7, 'days'], 'What percentage of the days of the week have an English name with exactly six letters?'),
  exact('months', [7, 12, 'months'], 'What percentage of the months have 31 days?', 'Months with 31 days'),
  exact('months', [11, 12, 'months'], 'What percentage of the months have at least 30 days?', 'Months with at least 30 days'),
  exact('months', [8, 12, 'months'], 'What percentage of the months have the letter R in their English name?', 'Months with an R in their name'),
  exact('months', [3, 12, 'months'], 'What percentage of the months begin with the letter J in English?'),
  exact('dice', [6, 36, 'throws'], 'You throw two dice. What percentage of all possible throws are doubles?', undefined, true),
  exact('dice', [11, 36, 'throws'], 'You throw two dice. What percentage of all possible throws have at least one six?', 'Throws of two dice with at least one six', true),
  exact('coins', [2, 8, 'results'], 'You throw three coins. What percentage of all possible results are three times the same side?', undefined, true),
  exact('cards', [12, 52, 'cards'], 'What percentage of an ordinary pack of 52 cards are kings, queens and jacks?', 'Playing cards that are kings, queens and jacks'),
  exact('cards', [4, 52, 'cards'], 'What percentage of an ordinary pack of 52 cards are aces?', 'Playing cards that are aces'),
  exact('chess', [32, 64, 'squares'], 'At the start of a chess game, what percentage of the squares have a piece on them?', 'Chess squares with a piece on them at the start'),
  exact('piano', [36, 88, 'keys'], 'What percentage of the keys on a normal piano are black?', 'Piano keys that are black'),
  exact('planets', [4, 8, 'planets'], 'What percentage of the planets in our Solar System have rings?', 'Planets in our Solar System with rings'),
  exact('planets', [3, 8, 'planets'], 'What percentage of the planets in our Solar System are smaller than the Earth?'),
  exact('snooker', [15, 22, 'balls'], 'What percentage of the balls on a snooker table are red at the start of a game?', 'Snooker balls that are red'),
  exact('hundred', [19, 100, 'numbers'], 'Look at all the numbers from 1 to 100. What percentage of them contain the digit seven?', 'Numbers up to 100 that contain a seven'),
  exact('hundred', [25, 100, 'numbers'], 'Look at all the numbers from 1 to 100. What percentage of them are prime numbers?', undefined, true),
  exact('scissors', [3, 9, 'results'], 'Two people play rock, paper, scissors once. What percentage of all possible results are a draw?', 'Rock, paper, scissors results that are a draw'),
  exact('dominoes', [7, 28, 'dominoes'], 'What percentage of an ordinary set of 28 dominoes are doubles?'),
  exact('football', [90, 1440, 'minutes'], 'What percentage of a whole day does a football match of 90 minutes take?', 'A whole day that a football match takes'),
  exact('teams', [2, 22, 'players'], 'Two full football teams are on the pitch. What percentage of the players are goalkeepers?', 'Football players on the pitch who are goalkeepers'),
  exact('teeth', [8, 32, 'teeth'], 'An adult with every wisdom tooth has 32 teeth. What percentage of them are the flat front teeth, the incisors?'),
  exact('stripes', [7, 13, 'stripes'], 'What percentage of the stripes on the flag of the United States are red?', 'Stripes on the US flag that are red'),
  exact('clock', [495, 1440, 'minutes'], 'A digital clock shows the hours and minutes of a whole day. What percentage of the time can you see a three?', undefined, true),
  exact('banana', [3, 6, 'letters'], 'What percentage of the letters in the word banana are an A?', 'Letters in the word banana that are an A'),
  exact('summer', [62, 365, 'days'], 'What percentage of a normal year is July and August together?', 'A normal year that is July and August'),
];
