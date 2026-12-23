import { Mp3Encoder } from '@breezystack/lamejs';

export function toPcm(samples: Float32Array): Int16Array {
  return Int16Array.from(samples, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767));
}

export function mp3(samples: Float32Array, rate: number, kbps: number): Buffer {
  const encoder = new Mp3Encoder(1, rate, kbps);
  const pcm = toPcm(samples);
  const chunks: Uint8Array[] = [];
  for (let i = 0; i < pcm.length; i += 1152) chunks.push(new Uint8Array(encoder.encodeBuffer(pcm.subarray(i, i + 1152))));
  chunks.push(new Uint8Array(encoder.flush()));
  return Buffer.concat(chunks);
}

export function wav(samples: Float32Array, rate: number): Buffer {
  const pcm = toPcm(samples);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + pcm.byteLength, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(pcm.byteLength, 40);
  return Buffer.concat([head, Buffer.from(pcm.buffer)]);
}
