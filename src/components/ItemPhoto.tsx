import { createContext, useContext, type SyntheticEvent } from "react";

/** Photos admins added, by item ID. Shared this way because timers and reports only know the ID. */
export const AddedPhotos = createContext<Record<string, string>>({});

const NO_PHOTO = "/no-photo.svg";

// Items added without a photo get a drawing of a box.
function showDrawing({ currentTarget: image }: SyntheticEvent<HTMLImageElement>) {
  // If the drawing won't load either, stop, or it would keep trying forever.
  if (image.getAttribute("src") !== NO_PHOTO) image.src = NO_PHOTO;
}

export function ItemPhoto({ itemId }: { itemId: string }) {
  const added = useContext(AddedPhotos)[itemId];
  // Decorative: the item's name is always written next to its photo, so alt is left empty.
  return (
    <img
      key={itemId} className="photo" src={added ?? `/items/${itemId}.webp`} onError={showDrawing}
      alt="" width={480} height={480} loading="lazy"
    />
  );
}
