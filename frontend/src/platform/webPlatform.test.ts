import { afterEach, describe, expect, it, vi } from "vitest";
import { webPlatform } from "./webPlatform";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubNavigator(values: Record<string, unknown>) {
  vi.stubGlobal("navigator", values);
}

describe("web platform", () => {
  it("returns the position", async () => {
    stubNavigator({
      geolocation: {
        getCurrentPosition: (success: PositionCallback) =>
          success({ coords: { latitude: 1, longitude: 2 } } as GeolocationPosition),
      },
    });
    await expect(webPlatform.geolocation.getPosition()).resolves.toEqual({ latitude: 1, longitude: 2 });
  });

  it.each([
    [
      "refused",
      {
        geolocation: {
          getCurrentPosition: (_: unknown, fail: (error: Error) => void) => fail(new Error("no")),
        },
      },
    ],
    ["missing", {}],
  ])("rejects when location is %s", async (_, values) => {
    stubNavigator(values);
    await expect(webPlatform.geolocation.getPosition()).rejects.toThrow();
  });

  it.each([
    [undefined, "shared"],
    [new DOMException("", "AbortError"), "cancelled"],
  ])("shares (%s)", async (error, result) => {
    stubNavigator({ share: () => (error ? Promise.reject(error) : Promise.resolve()) });
    await expect(webPlatform.share({ title: "t", url: "u" })).resolves.toBe(result);
  });

  it("copies the link without a share sheet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ clipboard: { writeText } });
    await expect(webPlatform.share({ title: "t", url: "u" })).resolves.toBe("copied");
    expect(writeText).toHaveBeenCalledWith("u");
  });

  it.each([true, undefined])("picks a file (camera: %s)", async (fromCamera) => {
    const file = new File(["x"], "x.pdf");
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
      expect(this.accept).toBe(".pdf");
      Object.defineProperty(this, "files", { value: [file] });
      this.dispatchEvent(new Event("change"));
    });
    await expect(webPlatform.files.pick({ accept: ".pdf", fromCamera })).resolves.toBe(file);
  });

  it("returns nothing when picking is cancelled", async () => {
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
      this.dispatchEvent(new Event("cancel"));
    });
    await expect(webPlatform.files.pick({ accept: ".pdf" })).resolves.toBeNull();
  });

  it("opens directions in a new tab", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    webPlatform.openDirections({ latitude: 31.9, longitude: 35.9 });
    expect(open).toHaveBeenCalledWith(
      "https://www.google.com/maps/dir/?api=1&destination=31.9,35.9",
      "_blank",
      "noopener",
    );
  });

  it("never writes secrets to web storage", async () => {
    await webPlatform.secureStorage.set("key", "secret");
    expect(await webPlatform.secureStorage.get("key")).toBe("secret");
    expect(JSON.stringify({ ...localStorage })).not.toContain("secret");
    await webPlatform.secureStorage.remove("key");
    expect(await webPlatform.secureStorage.get("key")).toBeNull();
  });

  it("works without vibration, speech and push", () => {
    stubNavigator({});
    const onError = vi.fn();
    expect(() => webPlatform.haptics.tap()).not.toThrow();
    expect(webPlatform.speech.canSpeak()).toBe(false);
    expect(webPlatform.speech.canListen()).toBe(false);
    webPlatform.speech.listen({ language: "en", onResult: vi.fn(), onEnd: vi.fn(), onError })();
    expect(onError).toHaveBeenCalledOnce();
    expect(webPlatform.push.isSupported()).toBe(false);
  });

  it.each([true, false])("asks for push permission (granted: %s)", async (isGranted) => {
    vi.stubGlobal("Notification", { requestPermission: async () => (isGranted ? "granted" : "denied") });
    await expect(webPlatform.push.requestPermission()).resolves.toBe(isGranted);
  });

  it.each([
    ["ar", "ar-JO"],
    ["en", "en-US"],
  ])("speaks %s", (language, locale) => {
    const spoken: { lang: string; rate: number; onend?: () => void }[] = [];
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        rate = 1;
      },
    );
    vi.stubGlobal("speechSynthesis", {
      cancel: vi.fn(),
      speak: (u: (typeof spoken)[number]) => spoken.push(u),
    });
    const onEnd = vi.fn();
    webPlatform.speech.speak({ text: "x", language, rate: 1.5, onEnd });
    expect(spoken[0]).toMatchObject({ lang: locale, rate: 1.5 });
    spoken[0]?.onend?.();
    expect(onEnd).toHaveBeenCalledOnce();
    webPlatform.speech.stopSpeaking();
  });

  it("listens and stops", () => {
    const recognizer = {
      start: vi.fn(),
      stop: vi.fn(),
      lang: "",
      onresult: null as ((event: unknown) => void) | null,
    };
    vi.stubGlobal(
      "SpeechRecognition",
      class {
        constructor() {
          return recognizer;
        }
      },
    );
    const onResult = vi.fn();
    const stop = webPlatform.speech.listen({ language: "ar", onResult, onEnd: vi.fn(), onError: vi.fn() });
    recognizer.onresult?.({ results: [[{ transcript: "وظائف" }]] });
    stop();
    expect(recognizer.lang).toBe("ar-JO");
    expect(onResult).toHaveBeenCalledWith("وظائف");
    expect(recognizer.stop).toHaveBeenCalledOnce();
  });
});
