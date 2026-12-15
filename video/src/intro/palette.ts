/**
 * Colours and line weights measured from the character artwork itself
 * (video/intro/cut.py reports them), so every drawn part matches the painted ones.
 */
export const C = {
  paper: "rgb(252,227,183)",
  ink: "rgb(19,8,3)",
  coat: "rgb(60,50,41)",
  coatShade: "rgb(44,36,30)",
  coatLight: "rgb(72,61,51)",
  skin: "rgb(252,177,109)",
  skinShade: "rgb(229,150,88)",
  skinLight: "rgb(255,196,135)",
  beard: "rgb(91,56,29)",
  mouth: "rgb(32,8,4)",
  mouthDeep: "rgb(19,4,2)",
  teeth: "rgb(253,240,212)",
  tongue: "rgb(217,94,68)",
  tongueShade: "rgb(184,70,52)",
  shirt: "rgb(155,89,33)",
  wood: "rgb(176,118,62)",
  woodShade: "rgb(138,88,44)",
  card: "rgb(250,240,214)",
  cardShade: "rgb(232,214,178)",
  cardBack: "rgb(196,150,96)",
  cardBackShade: "rgb(170,126,78)",
  white: "rgb(255,252,244)",
  // the hero art's wrap
  tortilla: "rgb(240,200,132)",
  tortillaShade: "rgb(214,166,108)",
  grill: "rgb(178,112,58)",
  lettuce: "rgb(132,160,62)",
  meat: "rgb(120,62,35)",
  tomato: "rgb(214,84,52)",
  // the idea bulb
  bulbOn: "rgb(255,226,92)",
  bulbOff: "rgb(246,240,220)",
  bulbBase: "rgb(150,150,156)",
  bulbRay: "rgb(255,196,40)",
  // speech bubbles
  bubble: "rgb(255,252,244)",
};

/** Outline width of the painted figure, in source pixels. */
export const STROKE = 9;
/** Hands and small parts are drawn a touch finer, as in the painting. */
export const STROKE_FINE = 7.5;
