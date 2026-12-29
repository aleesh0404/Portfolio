import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({page}) => {
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
});

test('assets, section links and CV work under the Pages project path', async ({page, request}) => {
  await expect(page.locator('h1')).toHaveText('Alish Basnet.');
  const problems = await page.evaluate(async () => {
    const errors = [];
    for (const a of document.querySelectorAll('a[href^="#"],use')) {
      if (!document.getElementById(a.getAttribute('href').slice(1))) errors.push(a.outerHTML);
    }
    for (const image of document.images) {
      image.loading = 'eager';
      await image.decode().catch(() => errors.push(image.src));
    }
    for (const font of document.fonts) if (font.status !== 'loaded') errors.push(font.family);
    return errors;
  });
  expect(problems).toEqual([]);
  const cv = await request.get(await page.locator('#cv').getAttribute('href'));
  expect((await cv.body()).subarray(0,5).toString()).toBe('%PDF-');
  const download = page.waitForEvent('download');
  await page.locator('#cv').click();
  expect((await download).suggestedFilename()).toBe('Alish-Basnet-CV.pdf');
  expect((await request.get('package.json')).status()).toBe(404);
});

test('original lime and charcoal palette is consistent across sections', async ({page}) => {
  const lime = 'rgb(202, 255, 54)';
  const ink = 'rgb(7, 9, 8)';
  await expect(page.locator('body')).toHaveCSS('background-color', ink);
  await expect(page.locator('h1 span')).toHaveCSS('color', lime);
  await expect(page.locator('.primary')).toHaveCSS('background-color', lime);
  await expect(page.locator('#contact')).toHaveCSS('background-color', lime);
  await expect(page.locator('#email')).toHaveCSS('color', ink);
  await expect(page.locator('#screen b').first()).toHaveCSS('color', lime);
});

test('mobile navigation, personal skills and terminal input', async ({page}) => {
  for (const width of [320, 375, 390, 768, 900, 1024, 1440]) {
    await page.setViewportSize({width, height: 840});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('#journey + #dock + #skills + #certificates + #contact')).toHaveCount(1);
    expect((await page.locator('#terminal').boundingBox()).height).toBeCloseTo(840 * 0.72, 0);
    await expect(page.locator('#command-form b')).toHaveText('alish@alish');
    const {width: contentWidth} = await page.locator('#projects').boundingBox();
    for (const selector of ['#profile', '#terminal']) {
      const box = await page.locator(selector).boundingBox();
      expect(box.width).toBeCloseTo(contentWidth, 0);
    }
  }
  await page.setViewportSize({width: 390, height: 800});
  await page.locator('#toggle').click();
  await page.locator('nav a[href="#journey"]').click();
  await expect(page.locator('nav')).toBeHidden();
  await expect(page).toHaveURL(/#journey$/);
  await expect(page.locator('#work, #training')).toHaveCount(0);
  await expect(page.locator('.toolbox li')).toHaveText([
    'Web application security', 'Network security', 'OWASP Top 10',
    'Python', 'C (basics)', 'HTML & CSS', 'JavaScript (basics)',
    'Burp Suite Community', 'Wireshark', 'Ghidra'
  ]);
  await expect(page.locator('#personal h3')).toHaveText(['Spoken languages', 'Strengths', 'Interests']);
  await expect(page.locator('#personal li')).toHaveCount(11);
  await expect(page.locator('#personal .strengths')).toBeVisible();
  for (const heading of await page.locator('main h2').all()) {
    await expect(heading).toHaveCSS('color', 'rgb(202, 255, 54)');
    expect(await heading.evaluate(el => getComputedStyle(el, '::before').content)).toBe('none');
  }
  await expect(page.locator('#personal h3').first()).toHaveCSS('color', 'rgb(242, 245, 236)');
  await page.locator('.launch').click();
  await page.locator('#help').click();
  await expect(page.locator('#output')).toContainText('PORTFOLIO');
  await page.fill('#command', 'contact');
  await page.locator('#command').press('Enter');
  await expect(page.locator('#output a[href^="mailto"]')).toBeVisible();
  await page.fill('#command', 'all');
  await page.locator('#command').press('Enter');
  await expect(page.locator('#command')).toBeInViewport({ ratio: 1 });
  await page.locator('#close').click();
  await expect(page.locator('#dock #terminal')).toBeVisible();
});

test('keyboard, virtual files, input safety, history and shared terminal session', async ({page}) => {
  const field = page.locator('#command');
  const latest = page.locator('.entry').last();
  const run = async line => { await field.fill(line); await field.press('Enter'); };
  await page.keyboard.press('Control+k');
  await expect(page.locator('#console')).toBeVisible();
  await expect(field).toBeFocused();
  await run('ls');
  await expect(latest).toContainText('skills.txt');
  await field.fill('cat ski');
  await field.press('Tab');
  await expect(field).toHaveValue('cat skills.txt');
  await field.press('Enter');
  await expect(latest).toContainText('Python');
  await run('cd projects');
  await run('pwd');
  await expect(latest.locator('b')).toHaveText('alish@alish');
  await expect(latest).toContainText('/home/alish/projects');
  await run('cat nexus.txt');
  await expect(latest).toContainText('Scapy');
  await field.press('ArrowUp');
  await expect(field).toHaveValue('cat nexus.txt');
  await field.press('ArrowDown');
  await expect(field).toHaveValue('');
  await run('cd ..');
  await run('echo <img src=x>');
  await expect(latest.locator('img')).toHaveCount(0);
  await expect(latest.locator('p')).toHaveText('<img src=x>');
  await run('cat missing.txt');
  await expect(latest).toContainText('No such file');
  await run('unknown');
  await expect(latest).toContainText('command not found');
  await run('all');
  for (const value of ['Softwarica', 'Doctor Speed', 'Python', 'NepaCart', 'TryHackMe', 'Nepali', 'aleeshbasnet@gmail.com']) {
    await expect(latest).toContainText(value);
  }
  await expect(latest.getByRole('link', {name:'Download my CV'})).toHaveAttribute('href','Alish-Basnet-CV.pdf');
  await page.keyboard.press('Escape');
  await expect(page.locator('#dock #terminal')).toBeVisible();
  await expect(latest).toContainText('NepaCart');
  await run('clear');
  await expect(page.locator('.entry')).toHaveCount(0);
  await run('history');
  await expect(latest).toContainText('cat nexus.txt');
});

test('page and expanded terminal pass automated WCAG checks', async ({page}) => {
  for (const expanded of [false, true]) {
    if (expanded) {
      await page.locator('.launch').click();
      await page.locator('#command').fill('all');
      await page.locator('#command').press('Enter');
    }
    const {violations} = await new AxeBuilder({page})
      .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    expect(violations.map(v => [v.id, v.nodes.map(n => [n.target,n.failureSummary])])).toEqual([]);
  }
});

test('hero envelope opens Gmail compose addressed to Alish', async ({page, context}) => {
  await context.route('https://mail.google.com/**', route => route.fulfill({body: ''}));
  const popup = context.waitForEvent('page');
  await page.getByRole('link', {name: 'Email Alish in Gmail'}).click();
  const url = new URL((await popup).url());
  expect(url.origin).toBe('https://mail.google.com');
  expect(url.searchParams.get('view')).toBe('cm');
  expect(url.searchParams.get('to')).toBe('aleeshbasnet@gmail.com');
});

test('project cards and terminal list the same three projects', async ({page}) => {
  const names = ['Nexus NIDPS', 'PhantomTap', 'Doctor Speed'];
  await expect(page.locator('#projects h3')).toHaveText(names);
  await page.locator('.launch').click();
  const field = page.locator('#command');
  await field.fill('projects');
  await field.press('Enter');
  const result = page.locator('#output .entry').last();
  for (const name of names) await expect(result).toContainText(name);
  await expect(result.locator('a')).toHaveCount(3);
  await field.fill('cat projects/phantomtap.txt');
  await field.press('Enter');
  await expect(result.locator('a')).toHaveAttribute('href', 'https://github.com/aleesh0404/PhantomTap-Keylogger-');
});

test('certificate filters, preview, original PDF downloads, and terminal links', async ({page, request}) => {
  const cards = page.locator('.certificate:visible');
  await expect(page.locator('#skills + #certificates')).toBeVisible();
  for (const [name, count] of [['TryHackMe',4],['Red Team Leaders',2],['TCM Security',2],['Hackathon',1],['All',9]]) {
    await page.locator('.filters').getByRole('button', {name,exact:true}).click();
    await expect(cards).toHaveCount(count);
  }
  const paths = await page.locator('.cert-download').evaluateAll(links => links.map(link => link.href));
  expect(new Set(paths).size).toBe(9);
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.headers()['content-type']).toBe('application/pdf');
    expect((await response.body()).subarray(0,5).toString()).toBe('%PDF-');
  }
  await page.setViewportSize({width:375,height:812});
  await cards.first().locator('.cert-view').click();
  const modal = page.locator('#cert-preview');
  await expect(modal).toBeVisible();
  await expect(modal.locator('img')).toHaveJSProperty('naturalWidth',1800);
  await expect(modal.locator('#open-pdf')).toHaveAttribute('href', paths[0]);
  const download = page.waitForEvent('download');
  await modal.locator('#save-pdf').click();
  expect((await download).suggestedFilename()).toBe('dataforgood-nepal.pdf');
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await page.locator('.launch').click();
  await page.fill('#command','certificates');
  await page.locator('#command').press('Enter');
  await expect(page.locator('#output a[download]')).toHaveCount(9);
});
