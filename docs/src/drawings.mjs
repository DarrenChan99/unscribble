// Every drawing on the sheet, around the jet engine. To add one, add a line:
//   name   a file in examples/, also the name of its page in demos/
//   ask    what someone would type to get it
//   yaw    the two angles it is drawn between
//   pin    a shorter name for the sheet, if the request is long
//   play   slider values, drawn about halfway. Left out: the file's first slider
// The sheet has room for 8 around the jet engine. More than 8 start another block below.
export default [
  { name: 'robot-dog', ask: 'a robot dog, mid-step', yaw: [-40, 50] },
  { name: 'heart', ask: 'a human heart, cut open', yaw: [-32, 30] },
  {
    name: 'stirling-engine',
    ask: 'an engine that runs on hot air',
    pin: 'a Stirling engine',
    yaw: [-30, 25],
    play: { crank: [0, 540] },
  },
  {
    name: 'neural-network',
    ask: 'a neural network reading a digit',
    pin: 'a neural network',
    yaw: [-14, 12],
    play: { signal: [3, 3] },
  },
  {
    name: 'planetary-gearbox',
    ask: 'how a planetary gearbox slows a motor down',
    pin: 'a planetary gearbox',
    yaw: [-20, 30],
    play: { input: [0, 720], lift: [0, 82] },
  },
  { name: 'watch', ask: 'a mechanical watch, layer by layer', yaw: [-45, 35] },
  { name: 'tesseract', ask: 'the shadow of a 4D cube', pin: 'a 4D cube', yaw: [-10, 30] },
  {
    name: 'gradient-descent',
    ask: 'how gradient descent picks a valley',
    pin: 'gradient descent',
    yaw: [-25, 30],
    play: { steps: [40, 40] },
  },
];
/** Drawings with a page of their own, but no place on the sheet. */
export const MORE = [
  ['cycloidal-drive', 'a cycloidal drive'],
  ['harmonic-drive', 'a harmonic drive'],
  ['turbocharger', 'a turbocharger'],
  ['ball-bearing', 'a ball bearing'],
  ['quadcopter', 'how a drone turns on the spot'],
  ['espresso-machine', 'an espresso machine'],
  ['gear-reduction', 'a gear reduction'],
  ['robot-arm', 'a robot arm'],
  ['cpu-transistor', 'one transistor in a chip'],
  ['neuron', 'one artificial neuron'],
  ['dna', 'DNA, copying itself'],
  ['chain-rule', 'the chain rule'],
  ['vector-space', 'words as arrows'],
  ['ray-tracing', 'how a picture is ray traced'],
  ['saddle', 'a saddle surface'],
];
