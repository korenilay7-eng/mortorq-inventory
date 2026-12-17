const SIZE = 400;

/**
 * Crops a photo to a square and shrinks it, then turns it into text so it can be saved with the
 * item. A phone photo is several MB. This makes it roughly 20 KB, because every phone that opens
 * the inventory downloads it. Throws if the file isn't a picture this browser can open.
 */
export async function shrinkPhoto(file: File): Promise<string> {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const draw = canvas.getContext("2d")!;
  // JPEG has no see-through parts. Without this they'd turn black.
  draw.fillStyle = "#fff";
  draw.fillRect(0, 0, SIZE, SIZE);
  draw.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  picture.close();
  return canvas.toDataURL("image/jpeg", 0.75);
}
