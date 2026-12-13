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
  { id: 'ep5', n: 5, code: 'EP5-BISCUIT', also: ['EP5-VACUUM'], title: 'Five reports', day: 'Wednesday night and Thursday',
    lines: ['On Wednesday at 8 pm the parcel came. Cali told the other four two things from the clinic: keep still and they take you for furniture, and a wedge stops any door. Simba asked about Tanmay. She said he had shared his chicken. The vote on him stood at 1 of 5.',
      'On Thursday at 7:40 am Bethany named the robot vacuum Biscuit, set it for ten, put her headphones on and left. Simba watched the door shut.',
      'The robot took 31 photos that day, each from floor height, with the time and one line of its log.',
      'At 10:00 it left the dock with 6.4 kg on its lid that it could not account for. Floppy was asleep on it, and his fur is in the corner of every photo until he rolled off.',
      'At 10:02 Macy had eaten the kibble under the cupboard before the robot reached it.',
      'At 10:19 Cali kept still beside the laundry basket. The robot filed her under furniture, finished the bedroom and shut the door on her. She did not call out.',
      'At 10:41 Simba opened the back door from the handle, and the robot went out after him onto the grass. The door stayed open all day.',
      'At 10:50 Simba stood in the open garden gate. A minute later he had come back.',
      'At 11:05 Macy\'s claws were caught in a sheet off the washing line. The robot towed the sheet across the lawn with Macy on it.',
      'At 11:51 Simba was on the bedroom door handle, the door was open and Cali walked out. A minute later she had a shoe wedged under it.',
      'At 12:05 there were nine crumbs in a line across the lawn. Saki had carried a biscuit out to the lily pad to eat it alone, and the robot followed the crumbs.',
      'At 12:07 Floppy rolled off the lid onto the grass and went on sleeping.',
      'At 12:10 it photographed Saki for the first time. She was on the lily pad with the biscuit, wet through, and could not get back.',
      'It logged the lily pads as green floor and rolled in. Saki crossed its lid to the lawn, and it sank.',
      'At ten to six each of the five had a different account. Simba had fought a machine the size of the sofa. Macy had ridden it in armour. Cali had worked alone and had never been in the bedroom. Saki had solved it from the bookshelf. Floppy said he had a nap, which was true, and nobody believed him.',
      'Bethany came home at ten past six and went through the photos. At the door four of them started their accounts at once. She turned the phone round with the photo of Saki in the pond on it, and they stopped. Floppy said he had a nap.',
      'She took the robot out of the pond and put it in a tub of rice in the kitchen.',
      'She sent Tanmay the photo of Saki in the pond. He said he would bring a screwdriver on Saturday, and something sweet for Saki, who had had a day. Saki sat up at her name, then went and sat beside Bethany.',
      'That night the red dot crossed the kitchen floor and none of the five went after it. The vote on Tanmay went to 2 of 5.'],
    game: 'The robot\'s photo log for that day is in the notebook. All five trust you a little more, Saki most.' } ];
// what stays true from one episode to the next, and in the game
export const STANDING = [
  'The five are Simba the Orange General, Cali the Tiny Assassin, Macy the 5 A.M. Alarm, Saki the Shadow and Floppy the Fluffy Emperor.',
  'Tanmay is the army\'s sixth member, on probation. Cali and Saki are in favour of him: 2 of 5.',
  'Dinner is on Saturday at 7 pm. He is bringing a screwdriver, and something sweet for Saki.',
  'What the cats give back comes back slightly chewed.',
  'Cali does not call out when she is shut in. From the clinic she has two rules: keep still and they take you for furniture, and a wedge stops any door.',
  'Simba can open the back door from the handle. On Thursday he stood in the open gate and came back.',
  'Biscuit, the robot vacuum, is in a tub of rice in the kitchen until Saturday. Its photos number what it meets: Simba is obstacle 1, Macy 2, Cali 4, Floppy 5. Saki was its sixth, at 12:10 on Thursday.',
  'Floppy sleeps on the robot\'s lid. Saki takes a biscuit out to the lily pad to eat it alone.',
  'The five know what the photos show. Bethany has not said a word about it.',
  'Nobody has caught the Red Dot. Saki keeps a file on it. On Thursday night it crossed the kitchen floor and for once none of them went after it.'];
// the robot's obstacle photos for Thursday, as the episode showed them: [photo and time, its log line]
export const BISCUIT_LOG = [['Photo 1 · 10:00', 'Start. Load: plus 6.4 kg. Cause: not detected.'], ['Photo 3 · 10:02', 'Obstacle 2. Kibble under the cupboard: 0 left.'], ['Photo 6 · 10:19', 'Obstacle 4: not moving. Filed under furniture.'], ['Photo 7 · 10:20', 'Bedroom done. Door: closed.'], ['Photo 12 · 10:41', 'Back door: open. Opened by obstacle 1.'],
  ['Photo 15 · 10:50', 'Gate: open. Obstacle 1 is standing in it.'], ['Photo 16 · 10:51', 'Obstacle 1 has come back.'], ['Photo 19 · 11:05', 'Towing: 1 sheet, 1 obstacle. 4.3 kg.'], ['Photo 25 · 11:51', 'Door: open. Obstacle 4 has left the bedroom.'], ['Photo 26 · 11:52', 'Door: will not close. Cause: 1 shoe.'],
  ['Photo 27 · 12:05', 'Crumbs: 9, in a line. Collecting.'], ['Photo 28 · 12:07', 'Load: minus 6.4 kg. Obstacle 5: on the grass, not moving.'], ['Photo 29 · 12:10', 'Obstacle 6. First detection. It has a biscuit.'], ['Photo 29 · 12:10', 'Floor: green. Proceeding.'], ['Photo 30 · 12:11', 'Load: plus 3.9 kg.'], ['Photo 30 · 12:11', 'Load: 0.'], ['Photo 31 · 12:11', 'Water: yes. This is not a room.']];
