// Convert only known game tokens to single Unicode characters.
// Leave unknown tokens readable so new IDs are easy to find after a game update.
export const icons = Object.freeze({
  ATK: "\uE001",
  DEF: "\uE002",
  HP: "\uE003",
  SPD: "\uE004",
  INIT: "\uE005",
  KNW: "\uE006",
  SP: "\uE007",
  MANA: "\uE008",
  DMG: "\uE009",
  LUCK: "\uE00A",
  MOR: "\uE00B",
  XP: "\uE00C",
  COMM: "\uE00D",
  SCS: "\uE00E",
  LAW: "\uE00F",
  NECR: "\uE010",
  FOC: "\uE011",
  NP: "\uE012",
  MP: "\uE013",
  PDMG: "\uE014",
  MDMG: "\uE015",
  ADMG: "\uE016",
  HERO: "\uE017",
  UNIT: "\uE018"
});

export function replaceIcons(text) {
  return text.replace(/\[icon:([A-Za-z0-9_]+)\]/g, (original, name) =>
    Object.prototype.hasOwnProperty.call(icons, name) ? icons[name] : original
  );
}
