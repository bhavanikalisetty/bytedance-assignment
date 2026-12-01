export const projectRecord = {
  activeCut: '1 h 55 min',
  activeAssignment: '4 h 20 min',
  heistSubmitted: 34,
  heistReturned: 33,
  heistUsed: 19,
  models: [
    { name: 'Seedance 2.5', requests: 60, outputs: 55, unit: 'video takes' },
    { name: 'Seedream 5.5', requests: 21, outputs: 20, unit: 'reference stills' },
    { name: 'ElevenLabs Sound Effects v2', requests: 10, outputs: 10, unit: 'sound effects' },
    { name: 'ElevenLabs Multilingual v2', requests: 3, outputs: 3, unit: 'voice tests' }
  ],
  accounting: 'Seedance issued 57 task IDs. Two tasks failed after acceptance. Three other submissions timed out before a task ID came back. One Seedream request timed out. Counts exclude invalid API keys, local validation errors and polling.',
  studies: 'The archive also contains three exploratory OpenAI ImageGen stills and four voice lines synthesized locally with Kokoro. The final cut uses none of them. The archive records the three stills, but gives no request total for ImageGen.',
  timeMethod: 'Estimated from timestamped production activity through the final export. Idle gaps over 90 seconds and unattended tool or render waits are excluded. The full assignment includes the builder and earlier film studies.',
};
export const releaseSummary = 'Bhavani directed a 35-second multiplayer heist in a rain-soaked port. She chose the text-only Seedance opening after comparing it with a Seedream first-frame test. Codex translated her frame notes into replacement shots and edited the approved takes. The final cut uses 19 Seedance takes, an original instrumental and timed sound effects.';
export function modelTable() {
  return `<table class="model-table"><caption>Media-generation requests across the assignment</caption><thead><tr><th scope="col">Model</th><th scope="col">Requests</th><th scope="col">Returned</th></tr></thead><tbody>${projectRecord.models.map(m=>`<tr><th scope="row">${m.name}</th><td>${m.requests}</td><td>${m.outputs} ${m.unit}</td></tr>`).join('')}</tbody></table>`;
}
