// Convert only known game tokens to single Unicode characters.
// Leave unknown tokens readable so new IDs are easy to find after a game update.
export const icons = Object.freeze({
%MAP%
});

export function replaceIcons(text) {
  return text.replace(/\[icon:([A-Za-z0-9_]+)\]/g, (original, name) =>
    Object.prototype.hasOwnProperty.call(icons, name) ? icons[name] : original
  );
}
