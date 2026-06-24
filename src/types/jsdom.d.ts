declare module "jsdom" {
  export class JSDOM {
    window: Window & typeof globalThis;

    constructor(
      input?: string,
      options?: {
        url?: string;
        contentType?: string;
      },
    );
  }
}
