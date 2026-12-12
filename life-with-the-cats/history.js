// What has happened so far, in the series and in the game. One list, read by both.
// The game reads it when an episode code is added in the notebook; the board shows all of it; each new episode adds one entry.
// code: what is typed in the notebook. lines: what happened, in order. game: what adding the code changes.
export const HISTORY = [
  { id: 'ep4', n: 4, code: 'EP4-WORKDAY', title: 'Bring your cat to work day', day: 'Wednesday',
    lines: ['Cali rode to the clinic in Bethany\'s bag. Bethany found out that evening from the text "P.S. check your bag".',
      'At the clinic Cali kept still and passed for furniture, and saw that a wedge stops a door.',
      'Tanmay asked Bethany to dinner at the coffee machine. She said "I\'d love to." Saturday, 7 pm.',
      'His charger went missing and came back slightly chewed.',
      'Cali is the only one of the five who has met him.',
      'At 8 pm a parcel came, marked "VAC-3000, so quiet (not quiet)".'],
    game: 'Cali waits by your bag in the morning and trusts you a little more.' },
  { id: 'ep5', n: 5, code: 'EP5-BISCUIT', also: ['EP5-VACUUM'], title: 'The robot\'s log', day: 'Thursday',
    lines: ['Bethany named the robot vacuum Biscuit and started it from the round button on its lid before work. Simba watched her press it.',
      'Simba rode it to the front door and back.',
      'Macy followed the wet line from its mop and pulled the small mat across the room on her claws.',
      'At 10:20 it shut the bedroom door behind it with Cali inside. Cali did not call out.',
      'At the clinic Bethany took the fourth dot on its map for the laundry basket. Later the dot was against the door, and the basket is by the window.',
      'Saki came down from the bookshelf before dinner. She had Macy give up her last three pieces of kibble and put them in a line to the bedroom door.',
      'Tanmay pressed Retry on Bethany\'s phone from the break room. The robot hit the door while Simba hung on the handle, and the door opened.',
      'A lizard came out of the bedroom behind Cali and went up the living-room wall.',
      'At ten past six Bethany came home, counted five, and put a new bag of treats on top of the bookshelf.',
      'At 21:04 the robot logged a red light, moving, with its source within 0.6 m of the sofa.',
      'At half past two in the night the bag was on the floor, empty, one bottom corner chewed. The robot logged the cause as unknown.'],
    game: 'The robot\'s log for that day is in the notebook. Cali and Saki trust you a little more. If you have not had the treat bag case yet, it opens at once, as the episode left it.' } ];
// what stays true from one episode to the next, and in the game
export const STANDING = [
  'The five are Simba the Orange General, Cali the Tiny Assassin, Macy the 5 A.M. Alarm, Saki the Shadow and Floppy the Fluffy Emperor.',
  'Dinner is on Saturday at 7 pm.',
  'What the cats give back comes back slightly chewed.',
  'Cali does not call out when she is shut in.',
  'Biscuit, the robot vacuum, has its dock between the sofa and the bookshelf. It counts four cats as obstacles 1 to 4. It has never seen Saki, who sits above its lens.',
  'Simba knows the round button on the lid starts it.',
  'There is a lizard in the flat. It has lost its tail.',
  'Nobody has caught the Red Dot. Saki keeps a file on it. The robot\'s log puts its source within 0.6 m of the sofa.'];
// the robot's log for Thursday, as the episode showed it: [time or battery, line]
export const BISCUIT_LOG = [['10:00', 'Hello. I am Biscuit.'], ['10:00', 'Rooms known: 0.'], ['10:00', 'Obstacles: 4. Temperature 38°C. Filed under furniture.'], ['96%', 'Load: plus 4.1 kg. Continuing.'], ['96%', 'Front door reached. This is not a room.'],
  ['88%', 'Obstacle 2 will not move. Going round.'], ['88%', 'Mopped: 4 m. Floor still wet: 0 m.'], ['88%', 'The rug has moved 30 cm. Map updated.'], ['78%', 'Bedroom: 3 shoes. One is warm.'], ['10:20', 'Bedroom done. Door: closed.'],
  ['51%', 'Hall: 2 obstacles at the bedroom door. Loud. Avoiding.'], ['12%', 'Returning to dock.'], ['9%', 'Collected: 1.'], ['9%', 'Collected: 1.'], ['9%', 'Bedroom: skipped. Door closed.'], ['9%', 'Dock occupied. Obstacle 3 will not move.'],
  ['9%', 'Retry: bedroom. Requested from phone.'], ['9%', 'Door: open.'], ['4%', 'Obstacle 4 has left the bedroom.'], ['4%', 'Obstacle 5: small and cold. Lost.'], ['4%', 'Dock occupied. Parked beside it.'],
  ['18:10', 'Button pressed. Starting.'], ['18:10', 'Obstacle: owner. Stopping.'], ['21:04', 'Light: red, moving. Not on map.'], ['21:04', 'Source: within 0.6 m of the sofa.'], ['02:30', 'Sound near the bookshelf.'], ['02:30', 'Bag on floor: empty, slightly chewed.'], ['02:30', 'Cause: unknown.']];
