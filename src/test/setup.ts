import "@testing-library/jest-dom/vitest";

if (typeof Element !== "undefined") {
	Element.prototype.hasPointerCapture ??= () => false;
	Element.prototype.setPointerCapture ??= () => {};
	Element.prototype.releasePointerCapture ??= () => {};

	if (typeof window !== "undefined" && !("PointerEvent" in window)) {
		// @ts-expect-error PointerEvent polyfill for jsdom
		window.PointerEvent = class PointerEvent extends MouseEvent {};
	}

	HTMLElement.prototype.scrollIntoView ??= () => {};

	const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect;

	Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
		if (!(this instanceof Element)) {
			return new DOMRect(0, 0, 100, 20);
		}

		const rect = originalGetBoundingClientRect.call(this);

		if (rect.width === 0 && rect.height === 0) {
			return new DOMRect(rect.x, rect.y, 100, 20);
		}

		return rect;
	};
}
