import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { renderPageMetadata } from "./seo";

export function serveStatic(app: Express) {
  app.get("/index.html", (_req, res) => res.redirect(301, "/"));
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath, { index: false }));

  // fall through to index.html if the file doesn't exist
  app.use("/{*path}", async (req, res, next) => {
    try {
      const page = await renderPageMetadata(await fs.promises.readFile(path.resolve(distPath, "index.html"), "utf8"), req.originalUrl);
      res.status(page.status).type("html").send(page.html);
    } catch (error) { next(error); }
  });
}
