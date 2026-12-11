export function ItemPhoto({ itemId }: { itemId: string }) {
  // Decorative: the item's name is always written next to its photo, so alt is left empty.
  return <img className="photo" src={`/items/${itemId}.webp`} alt="" width={480} height={480} loading="lazy" />;
}
