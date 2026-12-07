import { context, requestExpandedMode } from '@devvit/web/client';

const startButton = document.querySelector<HTMLButtonElement>('#start-button');
const welcome = document.querySelector<HTMLElement>('#welcome');

if (!startButton || !welcome) {
  throw new Error('Tornado Chase splash elements are missing');
}

startButton.addEventListener('click', (event) => {
  requestExpandedMode(event, 'game');
});

const username = context?.username;
welcome.textContent = username
  ? `READY, u/${username}?`
  : 'READY TO OUTRUN THE STORM?';
