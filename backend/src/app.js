import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { ApiError, CrosswalkService } from "./crosswalk-service.js";

const NAME = "India Criminal Law Section Crosswalk API (BPR&D)";
export const ATTRIBUTION_FALLBACK =
  "Bureau of Police Research and Development (BPR&D) / Central Academy for Police Training (CAPT) Bhopal, Ministry of Home Affairs, Government of India (bprd.mha.gov.in)";

const ENDPOINTS = [
  "GET /health",
  "GET /v1/codes",
  "GET /v1/crosswalk[?pair=&from=&to=&section=&change=&q=&limit=&offset=]",
  "GET /v1/crosswalk/:pair[?change=&section=&q=&limit=&offset=]",
  "GET /v1/lookup/:code/:section",
  "GET /v1/meta",
];

const distDir = fileURLToPath(new URL("../../frontend/dist", import.meta.url));
const PAGES = ["/", "/docs", "/playground", "/status", "/guides"];

export function createApp(options = {}) {
  const app = express();
  const service = options.crosswalkService ?? new CrosswalkService({ dataDir: options.dataDir });

  app.set("trust proxy", options.trustProxy ?? 1);
  app.disable("x-powered-by");
  app.use(cors({ origin: "*", methods: ["GET", "HEAD", "OPTIONS"], allowedHeaders: ["Content-Type", "Accept"] }));

  const limiter =
    options.rateLimit !== false
      ? rateLimit({
          windowMs: 15 * 60 * 1000,
          limit: options.rateLimitMax ?? 100,
          standardHeaders: false,
          legacyHeaders: false,
          handler: (req, res) =>
            res.set('Retry-After', String(Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000))).status(429).json({
              success: false,
              error: {
                code: "RATE_LIMITED",
                message: "Too many requests. The limit is 100 requests per 15 minutes per IP address on each server instance.",
              },
            }),
        })
      : (req, res, next) => next();

  const ok = (res, data, meta = {}) => {
    const { latest_fetched_at, attribution } = service.meta;
    res.status(200).json({
      success: true,
      data,
      meta: {
        ...meta,
        attribution: attribution ?? ATTRIBUTION_FALLBACK,
        latest_fetched_at,
      },
    });
  };

  const info = (req, res) =>
    ok(res, {
      name: NAME,
      description:
        "Free, keyless REST API providing a bidirectional section crosswalk across IPC 1860 <-> BNS 2023, CrPC 1973 <-> BNSS 2023, and IEA 1872 <-> BSA 2023 from official BPR&D CAPT Bhopal comparison tables.",
      coverage: service.coverage(),
      endpoints: ENDPOINTS,
      rate_limit: "100 requests per 15 minutes per IP address, counted on each server instance",
      status: "operational",
    });

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { index: false }));
    const sendPage = (file) => (req, res, next) =>
      req.accepts(["json", "html"]) === "html" ? res.sendFile(path.join(distDir, file)) : next();
    for (const page of PAGES) app.get(page, sendPage(page === "/" ? "index.html" : `${page.slice(1)}/index.html`));
    app.get("/guides/:id", (req, res, next) =>
      req.accepts(["json", "html"]) === "html" &&
      /^[a-z0-9-]+$/.test(req.params.id) &&
      fs.existsSync(path.join(distDir, "guides", req.params.id, "index.html"))
        ? res.sendFile(path.join(distDir, "guides", req.params.id, "index.html"))
        : next(),
    );
  }

  app.get("/", limiter, info);
  app.get("/health", limiter, info);

  const v1 = express.Router();
  v1.use(limiter);

  v1.get("/codes", (req, res) => {
    const result = service.listCodes();
    ok(res, result, { count: result.codes.length });
  });

  v1.get("/crosswalk", (req, res) => {
    const result = service.queryCrosswalk(req.query);
    ok(res, result.items, {
      count: result.items.length,
      total_matched: result.total_matched,
      ...result.filters,
    });
  });

  v1.get("/crosswalk/:pair", (req, res) => {
    const result = service.queryCrosswalk(req.query, req.params.pair);
    ok(res, result.items, {
      count: result.items.length,
      total_matched: result.total_matched,
      ...result.filters,
    });
  });

  v1.get("/lookup/:code/:section", (req, res) => {
    const result = service.lookup(req.params.code, req.params.section);
    ok(res, result, { count: result.mappings.length });
  });

  v1.get("/meta", (req, res) => {
    ok(res, service.provenance(), { count: service.records.length });
  });

  app.use("/v1", v1);

  app.use((req, res) => {
    if (
      req.accepts(["json", "html"]) === "html" &&
      req.path !== "/v1" &&
      !req.path.startsWith("/v1/") &&
      fs.existsSync(path.join(distDir, "404.html"))
    ) {
      return res.status(404).sendFile(path.join(distDir, "404.html"));
    }
    return res.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: `Route '${req.method} ${req.path}' not found. See GET /health for the endpoint list.`,
      },
    });
  });

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof ApiError) {
      return res.status(err.status).json({
        success: false,
        error: { code: err.code, message: err.message, ...err.extra },
      });
    }
    if (!options.quiet) console.error(err);
    return res.status(500).json({
      success: false,
      error: { code: "INTERNAL_ERROR", message: "An unexpected internal server error occurred." },
    });
  });

  return { app, service };
}
