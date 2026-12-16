import { DisplayMock } from '../../../src/mocks/display.js';

export const PREVIEW_WIDTH = 128;
export const PREVIEW_HEIGHT = 64;

export function createBarloPreviewDisplay(): DisplayMock {
  return new DisplayMock(PREVIEW_WIDTH, PREVIEW_HEIGHT);
}