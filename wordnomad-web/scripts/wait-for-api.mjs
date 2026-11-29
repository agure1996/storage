// Waits until the backend (wordnomad-api) says it is healthy, then exits so the next command can start.
// Used by `npm run dev`: start the backend and the frontend together, and the page opens once the API is up.
// No dependencies on purpose: plain Node 22 (built-in fetch).

const api = process.env.WORDNOMAD_API ?? 'http://127.0.0.1:8765';
const healthUrl = `${api}/actuator/health`;
const timeoutSeconds = Number(process.env.WORDNOMAD_API_WAIT_SECONDS ?? 300);

const started = Date.now();
let lastProblem = '';

console.log(`Waiting for the backend at ${healthUrl} ...`);

while (true) {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(2000) });
    const body = await response.json().catch(() => ({}));
    if (response.ok && body.status === 'UP') {
      const seconds = Math.round((Date.now() - started) / 1000);
      console.log(`Backend is up (${seconds}s). Starting the frontend.`);
      process.exit(0);
    }
    lastProblem = `answered ${response.status}, status ${body.status ?? 'unknown'}`;
  } catch {
    lastProblem = 'not reachable yet';
  }

  const waited = (Date.now() - started) / 1000;
  if (waited >= timeoutSeconds) {
    console.error(`\nGave up after ${timeoutSeconds}s: backend ${lastProblem}.`);
    console.error('Is WordNomadApplication running (IntelliJ or WordNomad.bat)? Check its log for errors.');
    console.error('To start the frontend without waiting: npm run dev:now');
    process.exit(1);
  }
  if (waited >= 4 && Math.round(waited) % 5 === 0) {
    console.log(`  still waiting (${Math.round(waited)}s): backend ${lastProblem}. Start WordNomadApplication in IntelliJ, or use npm run dev:now to skip.`);
  }
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
