import { describe, expect, it } from "vite-plus/test";
import {
	isKeyboardInsetOpen,
	visualViewportBottomInset,
	visualViewportHeightShrink,
} from "./visualViewport";

describe("visualViewportBottomInset", () => {
	it("is zero when the visual viewport fills the window", () => {
		expect(
			visualViewportBottomInset({
				innerHeight: 844,
				viewportHeight: 844,
				viewportOffsetTop: 0,
			}),
		).toBe(0);
	});

	it("measures the keyboard gap under a shrunk visual viewport", () => {
		expect(
			visualViewportBottomInset({
				innerHeight: 844,
				viewportHeight: 500,
				viewportOffsetTop: 0,
			}),
		).toBe(344);
	});

	it("subtracts visual viewport pan from the inset", () => {
		expect(
			visualViewportBottomInset({
				innerHeight: 844,
				viewportHeight: 500,
				viewportOffsetTop: 40,
			}),
		).toBe(304);
	});
});

describe("visualViewportHeightShrink", () => {
	it("is zero when the viewport is as tall as the closed height", () => {
		expect(visualViewportHeightShrink(844, 844)).toBe(0);
	});

	it("measures a keyboard-sized shrink from the closed height", () => {
		expect(visualViewportHeightShrink(844, 500)).toBe(344);
	});

	it("does not go negative when the viewport grows", () => {
		expect(visualViewportHeightShrink(844, 900)).toBe(0);
	});
});

describe("isKeyboardInsetOpen", () => {
	it("ignores small chrome changes and accepts a keyboard-sized gap", () => {
		expect(isKeyboardInsetOpen(40)).toBe(false);
		expect(isKeyboardInsetOpen(120)).toBe(true);
		expect(isKeyboardInsetOpen(visualViewportHeightShrink(844, 500))).toBe(
			true,
		);
	});
});
