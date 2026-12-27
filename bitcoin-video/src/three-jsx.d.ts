// React Three Fiber's intrinsic element typings (mesh, group, boxGeometry, ...) are not part of
// the program by default; this file registers them with the React JSX namespace.
import type {ThreeElements} from '@react-three/fiber';

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}
