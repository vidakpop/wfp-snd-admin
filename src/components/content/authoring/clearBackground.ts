/**
 * White background removal for uploaded pictures, done in the browser.
 *
 * Only the white that touches the picture's edge goes. Eyes, teeth and white
 * clothes inside an outline stay white, and a photo or a full scene (edges
 * that are not white) is left exactly as it was picked.
 */

/** As light as paper, allowing for JPEG speckle. */
const WHITE = 236;
/** How much of the edge must be white before it counts as a background. */
const EDGE_SHARE = 0.9;
/** Larger than any picture on the tablet's screen. */
const MAX_SIDE = 1600;
/** Empty space kept around the figure, as a share of its longest side. */
const MARGIN = 0.03;

export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Clears the background in place. Returns where the figure is, or null when
 * the picture has no white background (nothing is changed then).
 */
export function clearWhite({ data, width, height }: Pixels): Box | null {
  const count = width * height;
  const lightness = (i: number) => Math.min(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!);
  const isWhite = (i: number) => data[i * 4 + 3]! > 250 && lightness(i) >= WHITE;

  const edge: number[] = [];
  for (let x = 0; x < width; x++) edge.push(x, count - width + x);
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1);
  const start = edge.filter(isWhite);
  if (start.length < edge.length * EDGE_SHARE) return null;

  // Spread inwards from the edge through everything white.
  const outside = new Uint8Array(count);
  const queue = new Int32Array(count);
  let end = 0;
  const visit = (i: number) => {
    if (outside[i] === 0 && isWhite(i)) {
      outside[i] = 1;
      queue[end++] = i;
    }
  };
  start.forEach(visit);
  for (let at = 0; at < end; at++) {
    const i = queue[at]!;
    const x = i % width;
    if (x > 0) visit(i - 1);
    if (x < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < count - width) visit(i + width);
  }

  // The outline's own pixels are mixed with white. Take the white back out,
  // or the figure keeps a pale rim on a coloured card.
  const near = (i: number) => {
    const x = i % width;
    const y = (i - x) / width;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height && outside[ny * width + nx] === 1) {
          return true;
        }
      }
    }
    return false;
  };
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let i = 0; i < count; i++) {
    if (outside[i] === 1) {
      data[i * 4 + 3] = 0;
      continue;
    }
    if (near(i)) {
      const solid = Math.min(1, (255 - lightness(i)) / 128);
      if (solid < 1) {
        for (let c = 0; c < 3; c++) {
          const k = i * 4 + c;
          data[k] = solid === 0 ? 255 : (data[k]! - 255 * (1 - solid)) / solid;
        }
        data[i * 4 + 3] = Math.round(solid * 255);
      }
    }
    // Faint specks left by JPEG do not count as part of the figure.
    if (data[i * 4 + 3]! < 64) continue;
    const x = i % width;
    const y = (i - x) / width;
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  if (right < left) return null; // a blank page: keep it as picked
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

/**
 * The picture without its white background, centred on a clear square so it
 * fills a card as well as a round frame. Null when there was nothing to
 * remove or the browser cannot read the file: upload the original then.
 */
export async function withoutWhiteBackground(file: File): Promise<File | null> {
  if (file.type === "image/svg+xml" || file.type === "image/gif") return null;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (bitmap === null) return null;
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const source = document.createElement("canvas");
  source.width = Math.max(1, Math.round(bitmap.width * scale));
  source.height = Math.max(1, Math.round(bitmap.height * scale));
  const from = source.getContext("2d", { willReadFrequently: true });
  from?.drawImage(bitmap, 0, 0, source.width, source.height);
  bitmap.close();
  if (!from) return null;
  const pixels = from.getImageData(0, 0, source.width, source.height);
  const figure = clearWhite(pixels);
  if (figure === null) return null;
  from.putImageData(pixels, 0, 0);

  const longest = Math.max(figure.width, figure.height);
  const side = Math.round(longest * (1 + MARGIN * 2));
  const square = document.createElement("canvas");
  square.width = side;
  square.height = side;
  square
    .getContext("2d")
    ?.drawImage(
      source,
      figure.left,
      figure.top,
      figure.width,
      figure.height,
      Math.round((side - figure.width) / 2),
      Math.round((side - figure.height) / 2),
      figure.width,
      figure.height,
    );
  const blob = await new Promise<Blob | null>((done) => square.toBlob(done, "image/png"));
  if (blob === null) return null;
  return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.png`, { type: "image/png" });
}
