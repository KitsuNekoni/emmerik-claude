// Width, height and docx image type from the file header, so the converter needs no image library.
// Returns null for formats Word documents cannot embed this way (SVG, WebP, AVIF, ...).
export function imageInfo(buf) {
    if (buf.length < 26) return null;
    // PNG: IHDR right after the signature.
    if (buf.readUInt32BE(0) === 0x89504e47) {
        return { type: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    // GIF87a / GIF89a: logical screen size, little-endian.
    if (buf.toString('ascii', 0, 3) === 'GIF') {
        return { type: 'gif', width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    // BMP: BITMAPINFOHEADER, height is negative for top-down bitmaps.
    if (buf.toString('ascii', 0, 2) === 'BM') {
        return { type: 'bmp', width: buf.readInt32LE(18), height: Math.abs(buf.readInt32LE(22)) };
    }
    // JPEG: walk the segments to the first start-of-frame marker.
    if (buf[0] === 0xff && buf[1] === 0xd8) {
        let i = 2;
        while (i + 9 < buf.length) {
            if (buf[i] !== 0xff) { i++; continue; }
            const marker = buf[i + 1];
            if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
            const len = buf.readUInt16BE(i + 2);
            const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
            if (isSof) return { type: 'jpg', width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
            i += 2 + len;
        }
    }
    return null;
}
