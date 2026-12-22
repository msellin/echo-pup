// Shared game code mentions these browser globals; on the server they are never reached (storage reads are try/catch).
declare const localStorage: Storage;
interface Storage {
  readonly length: number;
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
  key(i: number): string | null;
}
declare const document: any; // eslint-disable-line @typescript-eslint/no-explicit-any
declare const navigator: any; // eslint-disable-line @typescript-eslint/no-explicit-any
