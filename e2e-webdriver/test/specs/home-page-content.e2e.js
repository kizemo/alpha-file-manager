import assert from 'node:assert/strict';
import { $, browser } from '@wdio/globals';
import {
  focusWindowThatContainsMainSidebar,
  waitForPathname,
} from '../helpers/main-window.js';

async function waitUntilHomeSectionNotLoading(loadingSelector) {
  await browser.waitUntil(async () => {
    return !(await $(loadingSelector).isExisting());
  }, {
    timeout: 120000,
    timeoutMsg: `Timed out waiting for ${loadingSelector} to disappear`,
  });
}

describe('Home page content', () => {
  it('loads user directories and drives after the home route is shown', async () => {
    await focusWindowThatContainsMainSidebar();

    // FORK-MODIFICATION 2026-12-03: the home page left the sidebar.
    // The `routes` array is also the sidebar data source, so the home entry had
    // to be removed from it; the page itself stays reachable at /home through
    // bookmarks, deep links and shortcuts. Clicking a sidebar button that no
    // longer exists can only fail, so navigate by URL instead - the same way
    // nav-sidebar.e2e.js reaches /extensions.
    await browser.url('/home');
    await waitForPathname('/home');

    await waitUntilHomeSectionNotLoading('.user-directories-section__loading');
    await waitUntilHomeSectionNotLoading('.drives-section__loading');

    if (await $('.user-directories-section__error').isExisting()) {
      const message = await $('.user-directories-section__error').getText();
      throw new Error(`User directories section error: ${message}`);
    }
    if (await $('.drives-section__error').isExisting()) {
      const message = await $('.drives-section__error').getText();
      throw new Error(`Drives section error: ${message}`);
    }

    const userDirectoriesRendered =
      await $('.user-directories-section__grid').isExisting()
      || await $('.user-directories-section__empty').isExisting();
    const drivesRendered =
      await $('.drives-section__grid').isExisting()
      || await $('.drives-section__empty').isExisting();

    assert.ok(
      userDirectoriesRendered,
      'Expected user directories list or empty placeholder after load',
    );
    assert.ok(
      drivesRendered,
      'Expected drives list or empty placeholder after load',
    );
  });
});
