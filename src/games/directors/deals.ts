/** Norbert reads them. New ones go at the end, because the ids are line numbers. */
export const DEALS = `
Sell the office windows
Rent the car park to a circus
Replace the lift with a rope
Charge employees for oxygen
Move the head office to a boat
Sell the same chair twice
Launch a perfume that smells of meetings
Buy a mountain and level it
Paint the factory with ketchup
Sell bottled fog to tourists
Insure the company against good ideas
Replace all managers with cardboard managers
Open a hotel with only one bed
Sell the emergency exits
Turn the staff toilets into flats
Put adverts on the inside of eyelids
Sponsor a very slow race car
Build a bridge to nowhere, with a toll
Sell umbrellas with holes, for fresh air
Buy ten thousand left shoes
Name a volcano after the company
Replace the coffee with warm brown water
Rent out the night guard during the night
Sell the company song to an enemy
Build a second basement on the roof
Launch a phone that only rings
Buy a football team and make it play chess
Hire a wizard for the accounts
Sell ice cubes with a guarantee
Open a zoo with only pigeons
Turn the canteen into a museum of soup
Print our own holidays
Sell the stairs, one step at a time
Launch a diet of napkins
Give the robots a pay cut
Merge with our own shadow company
Buy the moon, in small monthly payments
Rent a crowd to applaud the results
Sell secondhand toothpicks
Dig for oil under the canteen
Replace the fire alarm with a polite letter
Teach the pigeons to deliver invoices
Sell invisible furniture
Buy an island that is only there at low tide
Launch a car without a reverse gear
Paint the lawn green and call it nature
Rent the boss to birthday parties
Sell yesterday's newspapers as history
Replace the servers with one clever hamster
Build a theme park about paperwork
Sell queue places in our own queue
Bottle the tears of the interns
Launch a toaster with a subscription
Move all problems to another floor
Sell the plants, and keep the pots
Buy a castle, for storage
Turn the complaints office into a waterfall
Sell silent alarm clocks
Hire actors to look busy
Open a school for expensive excuses
Replace the pensions with scratch cards
Sell air guitars with a real price
Build a statue of the last quarter
Launch a cheese that apologises
Rent the meeting room to ghosts
Buy a satellite to watch the car park
Sell the letter E to a rival
Turn the lobby into a swamp
Launch a soap that leaves you dirtier
Replace the chairs with exercise
Sell maps of our own building
Buy a cloud before it rains
Open a restaurant without a kitchen
Launch a dating service for printers
Sell the roof, weather included
Replace the logo with a stain
Rent goats to mow the carpet
Sell heavy balloons
Build a tunnel to the next desk
Launch a board game about tax
Sell snow in winter
Charge visitors for leaving
Buy the building next door, and lose it
Turn old invoices into wedding dresses
Launch a gym with only stairs
Sell our customers to each other
Put a slide in the law department
Replace the doorbell with an opera singer
Buy a haunted warehouse, with staff
Sell half a horse
Launch a waterproof tea bag
Rent out the lunch break
Turn the archive into a bonfire party
Sell square footballs
Build a lighthouse in the desert
Launch an airline that stays on the ground
Replace the first aid box with a poem
Sell spare Mondays
Buy a submarine for the pond
Launch a pillow made of bricks
Rent our reputation to somebody worse
Sell a recipe for boiled water
Turn the car park into a very flat hotel
Hire a rain dancer for the garden
Sell the wifi password as art
Launch a magazine about beige
Replace the audit with a magic show
Buy all the traffic lights, and keep them red
Sell mirrors that flatter
Build a factory that makes smaller factories
Launch a chocolate bar without chocolate
Rent a volcano for the barbecue
Sell the bins, with contents
Turn the boardroom into a sauna
Launch a clock that is right twice a day
Buy a choir to sing the bad news
Sell parking places in the river
Replace the security cameras with paintings
Launch a sandwich with a password
Sell the future, slightly used
Build a pyramid out of unsold mugs
Rent the lift as a very small cinema
Launch a hat for each finger
Sell shares in a sandwich
Buy a train and forget the rails
Turn the warehouse into a bouncy castle
Hire somebody to blame
Launch a shampoo for carpets and people
Sell the view from the broom cupboard
Replace the contracts with friendly winks
Buy a forest and sell the shade
Launch a calendar with nine months
Sell tickets to our next mistake
Build a wall of fame for nobody
Rent an iceberg for the drinks
Launch a robot that sighs
Sell sand to a beach
Turn the training budget into a boat
Replace the heating with angry emails
Launch a glue that nearly works
Buy an orchestra for the hold music
Sell the lost property, and the owners
Launch a tent with a mortgage
Build a golf course in the corridor
Replace the holidays with a photo of a beach
Sell stones as very slow pets
Launch a lemonade that stains the soul
Buy a helicopter to reach the third floor
Sell the staff birthday cake before the birthday
Turn the safe into a wine cellar
Launch a fridge that judges you
Rent our problems to a television show
Sell a bridge that belongs to somebody else
Replace the receptionist with a loud parrot
Launch a bank for buttons
Buy the silence of the parrot
Sell raincoats made of bread
Build a spa in the boiler room
Launch a pencil with a battery
Turn the apology letter into a hit song
Sell empty boxes as minimalism
Hire a poet to write the warnings
Launch a museum of things we broke
Buy a cannon for faster deliveries
Sell the air from the boss's office
Replace the ladder of success with a ramp for cash
Launch a ferry across the puddle
Rent bees for the open office
Sell winter coats for statues
Build the tallest cellar in the country
Launch a newspaper that only agrees
Turn the server room into a pizza oven
Sell our secrets before somebody steals them
Buy a prize, then win it
Launch a biscuit nobody can open
Replace the brakes with positive thinking
Sell the company cat, who refuses to leave
Rent a king for the opening ceremony
Launch a bath with wheels
Build a hospital for sick umbrellas
Sell dust from famous shelves
Turn the emergency fund into a fountain
Launch a taxi that drives you mad
Buy a windmill for the ceiling fan
Sell a hundred doors to a tent company
Replace the evidence with a nicer evidence
Launch a zero star hotel
Rent our lawyers as scarecrows
Sell soup by the metre
Build a fence around the internet
Launch a watch without hands, for relaxed people
Turn the staff party into a fine
Sell the office plant as a rainforest
Buy a rocket, some assembly required
Launch a mattress for standing up
Replace our values with a price list
Sell the last clean spoon
Rent a storm to test the roof
Launch a lottery that the company always wins
Build a maze between the desks and the exit
Sell fresh air by the slice
Turn the stationery cupboard into a casino
Launch a sofa that bills by the hour
Buy a dinosaur bone, probably chicken
Sell the instructions, and give the product away
Replace the parachutes with confidence
Launch a cruise around the car park
Rent the stage, the curtain and the applause
Sell a map to the treasure we already spent
Build a monument to the unknown expense
Launch a candle that smells of victory and burnt hair
Turn the water cooler into a profit centre
Buy a swamp and call it a resort
Sell a warranty for the warranty
`.trim().split('\n').map((line, i) => ({ id: `d${i}`, text: line.trim() }));
