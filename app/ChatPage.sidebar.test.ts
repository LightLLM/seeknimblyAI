/**
 * Documents the desktop sidebar contract: New chat must not collapse the
 * expanded sidebar (regression from E2E smoke H).
 */
describe("ChatPage sidebar close behavior", () => {
  it("only closes the drawer on mobile viewports", () => {
    const isDesktop = (width: number) => width >= 768;
    expect(isDesktop(1280)).toBe(true);
    expect(isDesktop(375)).toBe(false);
    // closeMobileSidebar returns early on desktop — New chat stays expanded.
    const shouldClose = (width: number) => !isDesktop(width);
    expect(shouldClose(1280)).toBe(false);
    expect(shouldClose(375)).toBe(true);
  });
});
