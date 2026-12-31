interface NookDesktopAPI {
  isElectron: boolean;
  platform: string;
  setWindowSize: (width: number, height: number, modal?: boolean) => void;
  setIgnoreMouseEvents: (ignore: boolean) => void;
  onOpenSettings: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    nookDesktop?: NookDesktopAPI;
  }
}

export {};
