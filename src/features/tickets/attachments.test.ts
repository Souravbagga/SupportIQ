import { describe, expect, it } from "vitest";

import {
  ALLOWED_CONTENT_TYPES,
  attachmentPath,
  contentTypeFor,
  fileProblem,
  formatFileSize,
  isAttachmentPathFor,
  MAX_ATTACHMENT_BYTES,
  storageFileName,
  uploadedFilesSchema,
} from "./attachments";

const WS = "11111111-1111-4111-8111-111111111111";
const MSG = "22222222-2222-4222-8222-222222222222";
const RANDOM = "33333333-3333-4333-8333-333333333333";

describe("contentTypeFor", () => {
  it("decides the type from the extension, ignoring case", () => {
    expect(contentTypeFor("photo.PNG")).toBe("image/png");
    expect(contentTypeFor("report.final.pdf")).toBe("application/pdf");
    expect(contentTypeFor("data.csv")).toBe("text/csv");
  });

  it("refuses files it doesn't allow, or without an extension", () => {
    expect(contentTypeFor("setup.exe")).toBeNull();
    expect(contentTypeFor("page.html")).toBeNull();
    expect(contentTypeFor("drawing.svg")).toBeNull();
    expect(contentTypeFor("README")).toBeNull();
  });

  it("only gives types the storage bucket accepts", () => {
    for (const name of [
      "a.png",
      "a.jpg",
      "a.gif",
      "a.webp",
      "a.txt",
      "a.zip",
      "a.docx",
      "a.xlsx",
    ]) {
      expect(ALLOWED_CONTENT_TYPES.has(contentTypeFor(name) ?? "")).toBe(true);
    }
  });
});

describe("fileProblem", () => {
  it("accepts an allowed file within the limit", () => {
    expect(fileProblem({ name: "a.pdf", size: MAX_ATTACHMENT_BYTES })).toBeNull();
  });

  it("explains what's wrong", () => {
    expect(fileProblem({ name: "a.exe", size: 10 })).toMatch(/can't be attached/);
    expect(fileProblem({ name: "a.pdf", size: 0 })).toMatch(/empty/);
    expect(fileProblem({ name: "a.pdf", size: MAX_ATTACHMENT_BYTES + 1 })).toMatch(/10 MB/);
  });
});

describe("storageFileName", () => {
  it("keeps safe names as they are", () => {
    expect(storageFileName("invoice-2026_01.pdf")).toBe("invoice-2026_01.pdf");
  });

  it("replaces spaces, accents and other characters", () => {
    expect(storageFileName("Café menu (final).pdf")).toBe("Cafe_menu_final_.pdf");
    expect(storageFileName("../../etc/passwd.txt")).toBe("etc_passwd.txt");
  });

  it("falls back to 'file' and keeps the extension when shortening", () => {
    expect(storageFileName("日本語.png")).toBe("file.png");
    const long = storageFileName(`${"a".repeat(200)}.xlsx`);
    expect(long).toHaveLength(80);
    expect(long.endsWith(".xlsx")).toBe(true);
  });
});

describe("attachment paths", () => {
  it("puts the file in the message's folder", () => {
    const path = attachmentPath(WS, MSG, "My file.pdf", RANDOM);
    expect(path).toBe(`${WS}/${MSG}/${RANDOM}-My_file.pdf`);
    expect(isAttachmentPathFor(path, WS, MSG)).toBe(true);
  });

  it("rejects paths outside that folder or with unsafe parts", () => {
    const other = "44444444-4444-4444-8444-444444444444";
    expect(isAttachmentPathFor(`${other}/${MSG}/x.pdf`, WS, MSG)).toBe(false);
    expect(isAttachmentPathFor(`${WS}/${other}/x.pdf`, WS, MSG)).toBe(false);
    expect(isAttachmentPathFor(`${WS}/${MSG}/a/b.pdf`, WS, MSG)).toBe(false);
    expect(isAttachmentPathFor(`${WS}/${MSG}/`, WS, MSG)).toBe(false);
    expect(isAttachmentPathFor(`${WS}/${MSG}/a b.pdf`, WS, MSG)).toBe(false);
  });
});

describe("uploadedFilesSchema", () => {
  it("cleans display names and limits the count", () => {
    const parsed = uploadedFilesSchema.parse([{ path: "p", name: "  a\u0007b.pdf  " }]);
    expect(parsed[0]?.name).toBe("ab.pdf");
    expect(uploadedFilesSchema.safeParse([]).success).toBe(false);
    expect(
      uploadedFilesSchema.safeParse(Array.from({ length: 6 }, () => ({ path: "p", name: "a" })))
        .success,
    ).toBe(false);
    expect(uploadedFilesSchema.safeParse([{ path: "p", name: "\u0001 " }]).success).toBe(false);
  });
});

describe("formatFileSize", () => {
  it("uses readable units", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(14 * 1024)).toBe("14 KB");
    expect(formatFileSize(2.4 * 1024 * 1024)).toBe("2.4 MB");
    expect(formatFileSize(10 * 1024 * 1024)).toBe("10 MB");
  });
});
