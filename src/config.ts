import { invisibleProdAzure } from "@invisible-labs/sdk/presets";

const ENV_KEYS = {
  BACKEND_API_TOKEN: "BACKEND_API_TOKEN",
  BACKEND_HOSTPORT: "BACKEND_HOSTPORT",
  BACKEND_PORT: "BACKEND_PORT",
  BACKEND_URL: "BACKEND_URL",
  COORDINATOR_WS_URL: "COORDINATOR_WS_URL",
  PORT: "PORT",
  TELEGRAM_BOT_TOKEN: "TELEGRAM_BOT_TOKEN",
  RENDER_EXTERNAL_URL: "RENDER_EXTERNAL_URL",
  TELEGRAM_WEBHOOK_SECRET: "TELEGRAM_WEBHOOK_SECRET",
  TELEGRAM_WEBHOOK_URL: "TELEGRAM_WEBHOOK_URL",
} as const;

const DEFAULT_BACKEND_HOST = "0.0.0.0";
const DEFAULT_BACKEND_PORT = 3000;
const LOCAL_BACKEND_URL_PREFIX = "http://127.0.0.1:";
const HTTP_PROTOCOL = "http://";
const HTTPS_PROTOCOL = "https:";
const WEBHOOK_URL_ERROR =
  "TELEGRAM_WEBHOOK_URL or RENDER_EXTERNAL_URL must be a valid HTTPS URL";
const MIN_PORT = 1;
const MAX_PORT = 65535;
const backendPort = parsePort();

export const config = {
  backendHost: DEFAULT_BACKEND_HOST,
  backendPort,
  backendUrl: getBackendUrl(backendPort),
};

/**
 * Use the public SDK route preset unless an integrator explicitly overrides
 * the coordinator route. Release trust remains embedded in the public SDK.
 */
export function getCoordinatorUrl(): string {
  return (
    getOptionalEnvironmentVariable(ENV_KEYS.COORDINATOR_WS_URL) ??
    invisibleProdAzure()
  );
}

export function getTelegramBotToken(): string {
  return requireEnvironmentVariable(ENV_KEYS.TELEGRAM_BOT_TOKEN);
}

/**
 * Return the public HTTPS origin used for Telegram webhooks.
 *
 * Render provides `RENDER_EXTERNAL_URL` automatically for web services. The
 * explicit `TELEGRAM_WEBHOOK_URL` override keeps local tunnel testing
 * possible without coupling local development to Render.
 */
export function getTelegramWebhookBaseUrl(): string | undefined {
  const configuredUrl =
    getOptionalEnvironmentVariable(ENV_KEYS.TELEGRAM_WEBHOOK_URL) ??
    getOptionalEnvironmentVariable(ENV_KEYS.RENDER_EXTERNAL_URL);
  if (configuredUrl === undefined) return undefined;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(configuredUrl);
  } catch {
    throw new Error(WEBHOOK_URL_ERROR);
  }

  if (parsedUrl.protocol !== HTTPS_PROTOCOL) {
    throw new Error(WEBHOOK_URL_ERROR);
  }

  return parsedUrl.origin;
}

export function getTelegramWebhookSecret(): string | undefined {
  return getOptionalEnvironmentVariable(ENV_KEYS.TELEGRAM_WEBHOOK_SECRET);
}

export function getBackendApiToken(): string {
  return requireEnvironmentVariable(ENV_KEYS.BACKEND_API_TOKEN);
}

function requireEnvironmentVariable(name: string): string {
  return requireNonEmptyValue(process.env[name], name);
}

function requireNonEmptyValue(value: string | undefined, name: string): string {
  const trimmedValue = value?.trim();
  if (!trimmedValue) throw new Error(`Missing ${name}`);
  return trimmedValue;
}

function getOptionalEnvironmentVariable(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value || undefined;
}

function parsePort(): number {
  const configuredValue =
    process.env[ENV_KEYS.PORT] ?? process.env[ENV_KEYS.BACKEND_PORT];
  if (configuredValue === undefined) return DEFAULT_BACKEND_PORT;

  const port = Number(configuredValue);
  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new Error(
      `${ENV_KEYS.PORT} or ${ENV_KEYS.BACKEND_PORT} must be an integer between ${MIN_PORT} and ${MAX_PORT}`,
    );
  }

  return port;
}

function getBackendUrl(port: number): string {
  const explicitUrl = getOptionalEnvironmentVariable(ENV_KEYS.BACKEND_URL);
  if (explicitUrl) return explicitUrl;

  const privateHostPort = getOptionalEnvironmentVariable(
    ENV_KEYS.BACKEND_HOSTPORT,
  );
  if (privateHostPort) return `${HTTP_PROTOCOL}${privateHostPort}`;

  return `${LOCAL_BACKEND_URL_PREFIX}${port}`;
}
