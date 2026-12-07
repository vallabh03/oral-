// Advice shown when an on-device check finds a photo too dark, too bright or blurry.
// Shared so the translation check can list these texts (the checks themselves run in the browser).
export type ClientFlag = "too_dark" | "too_bright" | "blurry";
export const FLAG_MESSAGES: Record<ClientFlag, string> = {
  too_dark: "This photo looks too dark. Move to a window or turn on a light, then retake it.",
  too_bright: "This photo looks too bright or washed out. Avoid pointing the flash or light straight at the camera.",
  blurry: "This photo looks blurry. Hold the phone steady, tap the screen to focus, then retake it.",
};
