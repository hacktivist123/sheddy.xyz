import { skyline } from "./skyline";

self.onmessage = async ({ data }: MessageEvent<boolean>) => {
  try {
    // WebGL ignores flipY on ImageBitmap uploads.
    const bitmap = await createImageBitmap(skyline(data), { imageOrientation: "flipY" });
    self.postMessage(bitmap, { transfer: [bitmap] });
  } catch {
    self.postMessage(null);
  }
};
