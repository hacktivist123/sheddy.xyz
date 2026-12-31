import { skyline } from "./skyline";

self.onmessage = async ({ data }: MessageEvent<boolean>) => {
  try {
    const bitmap = await createImageBitmap(skyline(data), {
      imageOrientation: "flipY",
      premultiplyAlpha: "none",
    });
    self.postMessage(bitmap, { transfer: [bitmap] });
  } catch {
    self.postMessage(null);
  }
};
