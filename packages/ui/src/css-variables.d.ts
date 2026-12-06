import "react";

// A value from data goes in `style` as a custom property; a class such as `w-(--fill)` reads it.
declare module "react" {
  interface CSSProperties {
    [variable: `--${string}`]: string | number | undefined;
  }
}
