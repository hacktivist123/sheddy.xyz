import { paintGallery } from "./gallery-art";

self.onmessage = async ({ data }: MessageEvent<string[]>) => {
  try {
    const badges = await Promise.all(
      data.map(async (url) => {
        try {
          const response = await fetch(url);
          if (response.ok)
            return await createImageBitmap(await response.blob());
        } catch {
          return undefined;
        }
      }),
    );
    const art = await paintGallery(badges);
    const flip = (c: CanvasImageSource) =>
      createImageBitmap(c, {
        imageOrientation: "flipY",
        premultiplyAlpha: "none",
      });
    const papers = await Promise.all(art.papers.map(flip));
    const plaster = await flip(art.plaster);
    const oak = await flip(art.oak);
    const shadow = await flip(art.shadow);
    self.postMessage(
      { papers, plaster, oak, shadow },
      {
        transfer: [...papers, plaster, oak, shadow],
      },
    );
  } catch {
    self.postMessage(null);
  }
};
