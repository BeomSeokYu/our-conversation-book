type ExifrModule = typeof import("exifr");

function readAscii(view: DataView, start: number, length: number) {
  let result = "";

  for (let index = 0; index < length; index += 1) {
    result += String.fromCharCode(view.getUint8(start + index));
  }

  return result;
}

function parseExifDate(value: string) {
  const normalized = value.trim().replace(/\0/g, "");
  const match = normalized.match(
    /^(\d{4}):(\d{2}):(\d{2})(?:\s+\d{2}:\d{2}:\d{2})?$/,
  );

  if (!match) {
    return null;
  }

  const [, year, month, day] = match;
  return `${year}-${month}-${day}`;
}

function getIfdValueOffset(
  entryOffset: number,
  littleEndian: boolean,
  view: DataView,
) {
  return view.getUint32(entryOffset + 8, littleEndian);
}

function findExifDateInIfd(
  view: DataView,
  tiffOffset: number,
  ifdOffset: number,
  littleEndian: boolean,
): string | null {
  const entryCount = view.getUint16(tiffOffset + ifdOffset, littleEndian);

  for (let index = 0; index < entryCount; index += 1) {
    const entryOffset = tiffOffset + ifdOffset + 2 + index * 12;
    const tag = view.getUint16(entryOffset, littleEndian);
    const type = view.getUint16(entryOffset + 2, littleEndian);
    const count = view.getUint32(entryOffset + 4, littleEndian);

    if (type !== 2 || count === 0) {
      continue;
    }

    if (tag === 0x9003 || tag === 0x0132) {
      const valueOffset =
        count <= 4
          ? entryOffset + 8
          : tiffOffset + getIfdValueOffset(entryOffset, littleEndian, view);
      const rawValue = readAscii(view, valueOffset, Math.max(count - 1, 0));

      return parseExifDate(rawValue);
    }

    if (tag === 0x8769) {
      const exifIfdOffset = getIfdValueOffset(entryOffset, littleEndian, view);
      const nested = findExifDateInIfd(
        view,
        tiffOffset,
        exifIfdOffset,
        littleEndian,
      );

      if (nested) {
        return nested;
      }
    }
  }

  return null;
}

function extractJpegCapturedOn(buffer: ArrayBuffer) {
  const view = new DataView(buffer);

  if (view.getUint16(0, false) !== 0xffd8) {
    return null;
  }

  let offset = 2;

  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset, false);
    offset += 2;

    if ((marker & 0xff00) !== 0xff00) {
      break;
    }

    if (marker === 0xffda || marker === 0xffd9) {
      break;
    }

    const segmentLength = view.getUint16(offset, false);

    if (segmentLength < 2 || offset + segmentLength > view.byteLength) {
      break;
    }

    if (marker === 0xffe1 && readAscii(view, offset + 2, 6) === "Exif\u0000\u0000") {
      const tiffOffset = offset + 8;
      const byteOrder = readAscii(view, tiffOffset, 2);
      const littleEndian = byteOrder === "II";

      if (!littleEndian && byteOrder !== "MM") {
        return null;
      }

      const firstIfdOffset = view.getUint32(tiffOffset + 4, littleEndian);
      return findExifDateInIfd(view, tiffOffset, firstIfdOffset, littleEndian);
    }

    offset += segmentLength;
  }

  return null;
}

export async function extractPhotoCapturedOn(file: File) {
  const isJpeg =
    file.type === "image/jpeg" ||
    file.type === "image/jpg" ||
    /\.(jpe?g)$/i.test(file.name);
  const isHeif =
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    /\.(hei[cf])$/i.test(file.name);

  if (!isJpeg && !isHeif) {
    return null;
  }

  try {
    const exifr = (await import("exifr")) as ExifrModule;
    const metadata = await exifr.parse(file, [
      "DateTimeOriginal",
      "CreateDate",
      "ModifyDate",
    ]);
    const capturedAt =
      metadata?.DateTimeOriginal ?? metadata?.CreateDate ?? metadata?.ModifyDate;

    if (capturedAt instanceof Date && !Number.isNaN(capturedAt.getTime())) {
      return capturedAt.toISOString().slice(0, 10);
    }

    if (typeof capturedAt === "string") {
      const normalized = capturedAt.slice(0, 10).replace(/:/g, "-");

      if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
        return normalized;
      }
    }

    if (isHeif) {
      return null;
    }

    const buffer = await file.arrayBuffer();
    return extractJpegCapturedOn(buffer);
  } catch {
    if (!isJpeg) {
      return null;
    }

    try {
      const buffer = await file.arrayBuffer();
      return extractJpegCapturedOn(buffer);
    } catch {
      return null;
    }
  }
}
