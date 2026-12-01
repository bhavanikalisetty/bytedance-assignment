import { brand } from './release.js';

export const projectUrl = '/project/ai-hunter';
export const editorUrl = '/create?example=ai-hunter-heist';
export const trailerUrl = '/AI-Hunter-Catch-the-Uranium.mp4';
export function siteHeader(current) {
  const links = [['ai-film','Film'],['create','Create'],['project/ai-hunter','Project'],['moodboard','Moodboard'],['making-of','Making of']];
  const linksHtml = links.map(([route,label])=>`<a href="/${route}"${current===route?' aria-current="page"':current.startsWith(route+'/')?' aria-current="location"':''}>${label}</a>`).join('');
  return `<header class="mast"><div class="mast-inner"><a class="brand" href="/create" aria-label="${brand} home">${brand}</a><nav aria-label="Main navigation">${linksHtml}</nav></div></header>`;
}
