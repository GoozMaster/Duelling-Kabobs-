import React from "react";
import { continueRender, delayRender, staticFile } from "remotion";

/**
 * An SVG <image> that holds the frame until the picture has loaded, so no frame
 * is ever captured with a layer missing (SVG images are not awaited by Remotion).
 */
export function SvgImage({ name, ...rest }: { name: string } & React.SVGProps<SVGImageElement>) {
  const [handle] = React.useState(() => delayRender(`intro image ${name}`));
  const done = React.useRef(false);
  const finish = React.useCallback(() => {
    if (!done.current) {
      done.current = true;
      continueRender(handle);
    }
  }, [handle]);
  return (
    <image
      href={staticFile(`intro/${name}.png`)}
      x={0}
      y={0}
      width={1122}
      height={1402}
      onLoad={finish}
      onError={() => {
        console.error(`intro image failed: ${name}`);
        finish();
      }}
      {...rest}
    />
  );
}
