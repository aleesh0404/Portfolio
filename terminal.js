'use strict';

// A read-only, in-memory shell. Commands only read public portfolio content.
(() => {
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const text = element => element.textContent.trim().replace(/\s+/g, ' ');
  const terminal = $('#terminal');
  const dock = $('#dock');
  const modal = $('#console');
  const input = $('#command');
  const output = $('#output');
  const viewport = $('#screen');
  const path = $('#path');
  const home = '/home/guest';

  // Read even collapsed sections so the terminal always matches the site.
  function records(selector, fields) {
    return $$(selector).map(item => [...item.querySelectorAll(fields)].map(text).join('\n')).join('\n\n');
  }

  const projects = $$('.project').map(card => {
    const title = text(card.querySelector('h3'));
    const stack = [...card.querySelectorAll('li')].map(text).join(', ');
    return {
      file: title.split(' ')[0].toLowerCase() + '.txt',
      content: [title, text(card.querySelector('p')), stack, card.querySelector('a').href].join('\n')
    };
  });
  const certificates = $$('.certificate').map(card => ({
    title: text(card.querySelector('h3')),
    detail: text(card.querySelector('.issuer')) + ' · ' + text(card.querySelector('.cert-meta')),
    link: card.querySelector('.cert-download')
  }));
  const profile = {
    about: $$('#profile p').map(text).join('\n\n'),
    projects: projects.map(project => project.content).join('\n\n'),
    skills: records('.toolbox > div', 'h3, p'),
    practice: records('#work details', 'summary, p') + '\n' + $('#work a').href,
    certificates: certificates.map(c => c.title + '\n' + c.detail).join('\n\n'),
    experience: records('#experience article', 'span, h4, strong, p'),
    education: records('#learning article', 'span, h4, p'),
    training: $$('#training dt').map(term => text(term) + ' — ' + text(term.nextElementSibling)).join('\n'),
    personal: $$('#personal dt').map(term => text(term) + ' — ' + text(term.nextElementSibling)).join('\n'),
    contact: [text($('#email')), text($('#phone')), $('#github').href, $('#linkedin').href].join('\n')
  };
  const identity = 'Alish Basnet · Cybersecurity & IT Undergraduate';
  const sections = Object.keys(profile);
  const files = new Map();
  for (const section of sections) files.set(home + '/' + section + '.txt', profile[section]);
  for (const project of projects) files.set(home + '/projects/' + project.file, project.content);
  files.set(home + '/cv.pdf', 'Download my CV');
  const folders = ['/', '/home', home, home + '/projects'];

  const help = [
    'PORTFOLIO',
    '  whoami      about      projects',
    '  skills      practice   experience',
    '  education   training   personal',
    '  certificates  Download PDFs',
    '  contact     github     linkedin',
    '  cv          all',
    '',
    'SHELL',
    '  ls [path]     List files and folders',
    '  cd [path]     Change folder or go home',
    '  cat FILE      Read a file by name',
    '  pwd           Print the current folder',
    '  neofetch      Show a profile summary',
    '  date          Show Kathmandu time',
    '  history       List recent commands',
    '  clear         Clear the screen (Ctrl+L)',
    '  exit          Close the expanded terminal',
    '',
    'Use ↑ and ↓ for history and Tab to complete.',
    'Try cd projects, then ls and cat nexus.txt.'
  ].join('\n');
  const aliases = { certs: 'certificates', work: 'practice', learning: 'education', resume: 'cv', bio: 'about', links: 'contact', cls: 'clear', man: 'help' };
  const commands = ['help', 'all', 'whoami', ...sections, 'github', 'linkedin', 'cv', 'ls', 'cd', 'cat', 'pwd', 'neofetch', 'date', 'history', 'clear', 'exit', 'echo'];
  let cwd = home;
  const history = [];
  let historyIndex = 0;
  let draft = '';

  function resolve(raw) {
    const target = raw.replace(/^~(?=\/|$)/, home);
    const parts = target.startsWith('/') ? [] : cwd.split('/').filter(Boolean);
    for (const part of target.split('/')) {
      if (part === '..') parts.pop();
      else if (part && part !== '.') parts.push(part);
    }
    return '/' + parts.join('/');
  }

  function children(folder) {
    const prefix = folder === '/' ? '/' : folder + '/';
    return [...folders, ...files.keys()]
      .filter(name => name !== folder && name.startsWith(prefix) && !name.slice(prefix.length).includes('/'))
      .map(name => name.slice(prefix.length) + (folders.includes(name) ? '/' : ''))
      .sort();
  }

  function list(raw) {
    const target = resolve(raw);
    if (folders.includes(target)) return children(target).join('  ');
    if (files.has(target)) return target.split('/').at(-1);
    throw Error('ls: ' + raw + ': No such file or directory');
  }

  function read(raw) {
    const target = resolve(raw);
    if (folders.includes(target)) throw Error('cat: ' + raw + ': Is a directory');
    if (!files.has(target)) throw Error('cat: ' + raw + ': No such file');
    return files.get(target);
  }

  function run(name, args) {
    const cmd = Object.hasOwn(aliases, name) ? aliases[name] : name;
    if (Object.hasOwn(profile, cmd)) return profile[cmd];
    switch (cmd) {
      case 'help': return help;
      case 'whoami': return identity + '\nKathmandu, Nepal · Open to internships';
      case 'all': return identity + '\n\n' + sections.map(key => key.toUpperCase() + '\n' + profile[key]).join('\n\n') + '\n\nDownload my CV';
      case 'cv': return 'Download my CV';
      case 'github': return $('#github').href;
      case 'linkedin': return $('#linkedin').href;
      case 'pwd': return cwd;
      case 'ls': return list(args.find(arg => !arg.startsWith('-')) || '.');
      case 'cat': {
        if (!args.length) return 'Usage: cat FILE  (try cat about.txt)';
        const names = args.flatMap(arg => arg === '*.txt' ? children(cwd).filter(file => file.endsWith('.txt')) : [arg]);
        return names.map(read).join('\n\n');
      }
      case 'cd': {
        if (args.length > 1) throw Error('cd: too many arguments');
        const target = resolve(args[0] || '~');
        if (!folders.includes(target)) throw Error('cd: ' + args[0] + ': Not a directory');
        cwd = target;
        const shortName = cwd.replace(home, '~');
        path.textContent = ':' + shortName;
        return '';
      }
      case 'date': return new Date().toLocaleString('en-GB', {
        timeZone: 'Asia/Kathmandu', dateStyle: 'full', timeStyle: 'medium'
      }) + ' NPT';
      case 'neofetch': return [
        '     ▄▄▄▄      Alish Basnet',
        '   ▄██████▄    Kathmandu, Nepal',
        '   ██ ▉█ ▉█    Cybersecurity & IT',
        '   ████████    Class of 2027 (expected)',
        '   ▀ ▀  ▀ ▀    Open to internships'
      ].join('\n');
      case 'history': return history.map((line, i) => String(i + 1).padStart(3) + '  ' + line).join('\n');
      case 'echo': return args.join(' ');
      case 'clear': output.replaceChildren(); return '';
      case 'exit':
        if (modal.open) modal.close();
        else { input.blur(); return 'Terminal is already docked. Type help to continue.'; }
        return '';
      default: throw Error(name + ': command not found. Type help for available commands.');
    }
  }

  // Only the links already published in the document may become clickable.
  const links = new Map([
    ...certificates.map(c => [c.title, c.link]),
    ...$$('a[href^="https://"]').map(a => [a.href, a]),
    [text($('#email')), $('#email')], [text($('#phone')), $('#phone')], ['Download my CV', $('#cv')]
  ]);
  function print(entry, message, error = false) {
    const block = document.createElement('p');
    if (error) block.className = 'error';
    message.split('\n').forEach((line, i) => {
      if (i) block.append('\n');
      if (!links.has(line) || error) return block.append(line);
      const link = links.get(line).cloneNode(false);
      for (const attr of ['id', 'class', 'aria-label']) link.removeAttribute(attr);
      link.textContent = line;
      block.append(link);
    });
    entry.append(block);
  }

  function execute(raw, remember = true) {
    const line = raw.trim();
    input.value = '';
    if (!line) return;
    if (remember) {
      history.push(line);
      if (history.length > 100) history.shift();
    }
    historyIndex = history.length;
    draft = '';
    const entry = document.createElement('div');
    entry.className = 'entry';
    const prompt = document.createElement('div');
    const user = document.createElement('b');
    user.textContent = 'guest@alish';
    const location = document.createElement('span');
    location.className = 'path';
    location.textContent = path.textContent;
    prompt.append(user, location, '$ ' + line);
    entry.append(prompt);
    output.append(entry);
    const [name, ...args] = line.split(/\s+/);
    try {
      const result = run(name.toLowerCase(), args);
      if (result) print(entry, result);
    } catch (error) {
      print(entry, error.message, true);
    }
    if (output.childElementCount > 100) output.firstElementChild.remove();
    // Long results start at their heading, short ones keep the prompt visible.
    const top = entry.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
    viewport.scrollTop += top - 14;
  }

  function complete() {
    const value = input.value.trimStart();
    const start = value.lastIndexOf(' ') + 1;
    const word = value.slice(start);
    const prefix = word.slice(0, word.lastIndexOf('/') + 1);
    let choices = commands;
    if (start) {
      choices = children(resolve(prefix || '.')).map(file => prefix + file);
      if (value.startsWith('cd ')) choices = choices.filter(file => file.endsWith('/'));
    }
    const matches = choices.filter(item => item.startsWith(word));
    if (matches.length === 1) {
      const result = value.slice(0, start) + matches[0];
      if (input.value === result) return false;
      input.value = result;
    }
    else if (matches.length > 1) {
      const hints = document.createElement('div');
      hints.className = 'entry';
      hints.textContent = matches.join('  ');
      output.append(hints);
      if (output.childElementCount > 100) output.firstElementChild.remove();
      viewport.scrollTop = viewport.scrollHeight;
    }
    return matches.length > 0;
  }

  $('#command-form').addEventListener('submit', event => {
    event.preventDefault();
    execute(input.value);
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyIndex === history.length) draft = input.value;
      historyIndex = Math.max(0, Math.min(history.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[historyIndex] ?? draft;
      input.setSelectionRange(input.value.length, input.value.length);
    } else if (event.key === 'Tab' && !event.shiftKey && input.value.trim() && input.selectionStart === input.value.length) {
      if (complete()) event.preventDefault();
    } else if (event.ctrlKey && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      execute('clear', false);
    } else if (event.ctrlKey && event.key.toLowerCase() === 'c' && input.selectionStart === input.selectionEnd) {
      input.value = '';
      historyIndex = history.length;
      draft = '';
    }
  });
  input.addEventListener('input', () => { viewport.scrollTop = viewport.scrollHeight; });
  viewport.addEventListener('click', event => {
    if (!event.target.closest('a') && !window.getSelection().toString()) input.focus({ preventScroll: true });
  });
  $('#help').addEventListener('click', () => execute('help'));

  let opener;
  function expand() {
    if (modal.open) return modal.close();
    opener = document.activeElement;
    const previousScroll = viewport.scrollTop;
    const atEnd = previousScroll + viewport.clientHeight >= viewport.scrollHeight - 2;
    modal.append(terminal);
    modal.showModal();
    input.focus({ preventScroll: true });
    viewport.scrollTop = atEnd ? viewport.scrollHeight : previousScroll;
  }
  for (const button of $$('[data-launch]')) button.addEventListener('click', expand);
  $('#close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  modal.addEventListener('close', () => {
    dock.append(terminal);
    viewport.scrollTop = viewport.scrollHeight;
    opener?.focus({ preventScroll: true });
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd').textContent = '⌘ K';
  document.addEventListener('keydown', event => {
    if ($('#cert-preview').open) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (!event.repeat) expand();
    }
  });
})();
