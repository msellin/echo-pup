// Shared game code mentions these browser globals; on the server they are never reached (storage reads are try/catch).
declare const localStorage: { getItem(k: string): string | null; setItem(k: string, v: string): void };
declare const document: any; // eslint-disable-line @typescript-eslint/no-explicit-any
declare const navigator: any; // eslint-disable-line @typescript-eslint/no-explicit-any
