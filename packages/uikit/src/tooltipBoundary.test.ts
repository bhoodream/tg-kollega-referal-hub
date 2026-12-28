import { describe, expect, it } from 'vitest';
import {
  pointToVirtualElement,
  rectToVirtualElement,
  resolveTooltipReference,
} from './tooltipBoundary';

describe('rectToVirtualElement', () => {
  it('returns a virtual element with the same bounding rect', () => {
    const rect = new DOMRect(10, 20, 40, 30);
    const virtual = rectToVirtualElement(rect);
    const bounds = virtual.getBoundingClientRect();

    expect(bounds.left).toBe(10);
    expect(bounds.top).toBe(20);
    expect(bounds.width).toBe(40);
    expect(bounds.height).toBe(30);
  });
});

describe('pointToVirtualElement', () => {
  it('returns a zero-size rect at the given point', () => {
    const virtual = pointToVirtualElement(100, 200);
    const bounds = virtual.getBoundingClientRect();

    expect(bounds.left).toBe(100);
    expect(bounds.top).toBe(200);
    expect(bounds.width).toBe(0);
    expect(bounds.height).toBe(0);
  });
});

describe('resolveTooltipReference', () => {
  it('returns null for nullish input', () => {
    expect(resolveTooltipReference(null)).toBeNull();
    expect(resolveTooltipReference(undefined)).toBeNull();
  });

  it('wraps DOMRect in a virtual element', () => {
    const rect = new DOMRect(1, 2, 3, 4);
    const resolved = resolveTooltipReference(rect);
    expect(resolved).not.toBeNull();
    expect(typeof (resolved as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect).toBe('function');
  });

  it('passes through HTMLElement references', () => {
    const element = document.createElement('button');
    expect(resolveTooltipReference(element)).toBe(element);
  });
});
