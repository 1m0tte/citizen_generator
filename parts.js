// Part setup. File lists + natural sizes come from assets/parts/manifest.js
// (regenerate with `python3 tools/build_parts.py` after adding/removing SVGs).
//
// The artist's SVGs are each cropped to their own artwork, so every part is placed
// by an ANCHOR instead of a shared canvas:
//   ref   - what it sits on: "canvas", "body" or "head" (their placed boxes)
//   at    - [x, y] point on the ref box, as fractions (0..1, may go outside)
//   pin   - [x, y] point on the part itself (fractions) that is pinned to `at`
// All parts keep their natural size (the artist drew them at one shared scale).
// `fit` per file overrides the category anchor for that one file.
//
// - Order of CATEGORIES = order the category buttons cycle through.
// - `z` = drawing order (lower is drawn first / further back).
// - `optional: true` adds a "none" choice in front of the variants.

// Canvas in artist units. The character screen shows all of it.
window.CANVAS = { width: 2100, height: 2100 };

// Text on the flickering CRT marquee above the console.
window.BRAND = "MODEL CITIZEN";
// Shown while hovering the marquee; clicking it resets the character.
window.BRAND_HOVER = "REMODEL CITIZEN";

window.CATEGORIES = [
  { id: "body", label: "BODY", z: 0, start: 3,
    anchor: { ref: "canvas", at: [0.5, 1], pin: [0.5, 1] },
    fit: { "Body_Ghost.svg": { pin: [0.5, 0.97] } } },

  { id: "head", label: "HEAD", z: 1,
    anchor: { ref: "body", at: [0.5, 0], pin: [0.5, 0.92] },
    fit: {
      "Head_Creature.svg": { pin: [0.5, 0.85] },
      "Head_Knight.svg": { pin: [0.5, 0.96] },
    } },

  { id: "eyes", label: "EYES", z: 2,
    anchor: { ref: "head", at: [0.5, 0.46], pin: [0.5, 0.5] } },

  { id: "nose", label: "NOSE", z: 3,
    anchor: { ref: "head", at: [0.5, 0.62], pin: [0.5, 0.5] } },

  { id: "mouth", label: "MOUTH", z: 4,
    anchor: { ref: "head", at: [0.5, 0.78], pin: [0.5, 0.5] } },

  { id: "deco_head", label: "EXTRA", z: 5, optional: true,
    anchor: { ref: "head", at: [0.5, 0.5], pin: [0.5, 0.5] },
    fit: {
      "DecoHead_Beard0.svg":    { at: [0.5, 0.8], pin: [0.5, 0.25] },
      "DecoHead_Beard1.svg":    { at: [0.5, 0.7] },
      "DecoHead_Beard2.svg":    { at: [0.5, 0.86] },
      "DecoHead_Blush.svg":     { at: [0.5, 0.64] },
      "DecoHead_Catears.svg":   { at: [0.5, 0.3], pin: [0.5, 1] },
      "DecoHead_Earrings0.svg": { at: [0.5, 0.62] },
      "DecoHead_Earrings1.svg": { at: [0.5, 0.68] },
      "DecoHead_Eyepatch.svg":  { at: [0.5, 0.42] },
      "DecoHead_Glasses.svg":   { at: [0.5, 0.46] },
      "DecoHead_Headset.svg":   { at: [0.5, 0.5], pin: [0.5, 0.55] },
      "DecoHead_Horn.svg":      { at: [0.5, 0.08], pin: [0.5, 1] },
      "DecoHead_Lemon.svg":     { at: [0.7, 0.46] },
      "DecoHead_Mask.svg":      { at: [0.5, 0.8] },
      "DecoHead_Meow.svg":      { at: [0.5, 0.66] },
    } },

  { id: "hair", label: "HAIR", z: 6, optional: true, start: 2,
    anchor: { ref: "head", at: [0.5, 0.27], pin: [0.5, 1] },
    fit: {
      "Hair_Long.svg": { at: [0.5, -0.06], pin: [0.5, 0] },
      "Hair_Pony.svg": { at: [0.5, 0.14], pin: [0.5, 0.5] },
      "Hair_Punk.svg": { at: [0.5, 0.22], pin: [0.5, 1] },
    } },

  { id: "hat", label: "HAT", z: 7, optional: true,
    anchor: { ref: "head", at: [0.5, 0.28], pin: [0.5, 1] },
    fit: {
      "Hat_Helmet.svg": { at: [0.5, 0.42], pin: [0.5, 0.97] },
      "Hat_Large.svg":  { at: [0.5, 0.2], pin: [0.5, 0.95] },
    } },

  { id: "deco_body", label: "ITEM", z: 8, optional: true,
    anchor: { ref: "body", at: [0.8, 1], pin: [0.5, 1] },
    fit: {
      "DecoBody_Collar.svg":   { at: [0.5, 0], pin: [0.5, 0.1] },
      "DecoBody_Bell.svg":     { at: [0.5, 0.12], pin: [0.5, 0] },
      "DecoBody_Keyboard.svg": { at: [0.5, 0.55], pin: [0.5, 0.5] },
      "DecoBody_Music.svg":    { at: [0.5, 0.65], pin: [0.5, 0.5] },
    } },
].map((c) => ({ ...c, files: Object.keys(window.PART_FILES[c.id]) }));
