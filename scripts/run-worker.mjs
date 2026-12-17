const { MAIL_WORKER_URL, MAIL_WORKER_SECRET } = process.env;
if (!MAIL_WORKER_URL || !MAIL_WORKER_SECRET)
  throw Error("Configura MAIL_WORKER_URL y MAIL_WORKER_SECRET.");
if (
  !MAIL_WORKER_URL.startsWith("https://") &&
  !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(MAIL_WORKER_URL)
)
  throw Error("El worker requiere HTTPS.");
const response = await fetch(MAIL_WORKER_URL, {
  method: "POST",
  headers: { Authorization: "Bearer " + MAIL_WORKER_SECRET },
  signal: AbortSignal.timeout(240000),
});
if (!response.ok) throw Error("El worker devolvió HTTP " + response.status);
const result = await response.json();
console.log(
  JSON.stringify({
    accepted: result.accepted,
    retry_or_failed: result.retry_or_failed,
  }),
);
