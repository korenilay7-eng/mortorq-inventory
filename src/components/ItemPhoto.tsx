import type { SyntheticEvent } from "react";

const NO_PHOTO = "/no-photo.svg";

// Items an admin adds have no photo file, so they get a drawing of a box.
function showDrawing({ currentTarget: image }: SyntheticEvent<HTMLImageElement>) {
  // If the drawing won't load either, stop, or it would keep trying forever.
  if (image.getAttribute("src") !== NO_PHOTO) image.src = NO_PHOTO;
}

export function ItemPhoto({ itemId }: { itemId: string }) {
  // Decorative: the item's name is always written next to its photo, so alt is left empty.
  return (
    <img
      key={itemId} className="photo" src={`/items/${itemId}.webp`} onError={showDrawing}
      alt="" width={480} height={480} loading="lazy"
    />
  );
}
