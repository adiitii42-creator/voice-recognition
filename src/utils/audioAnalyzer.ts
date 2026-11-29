import { AcousticMetrics, SampleScenario } from '../types';

export interface DecodedAudioSummary {
  waveformPeaks: number[];
  metrics: AcousticMetrics;
}

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: 'sample-scam',
    title: 'Urgent Wire Transfer Request',
    subtitle: 'High-pressure emergency call pattern · Synthetic cadence profile',
    durationSec: 6.4,
    script:
      "Hey, don't ask questions right now. My phone broke and I'm calling from a stranger's number. I need eighteen hundred dollars wired immediately before they impound my car. Please don't tell Dad yet.",
    ttsStyle: 'Fast, urgent, slightly robotic cadence with unnatural flat pauses',
    voiceName: 'Puck',
    defaultFlags: {
      urgentMoneyRequest: true,
      asksForOtpOrCredentials: false,
      createsPanicOrSecrecy: true,
      unverifiedCallerIdentity: true,
    },
    profile: 'synthetic-scam',
  },
  {
    id: 'sample-ambiguous',
    title: 'Compressed Airport Voicemail',
    subtitle: 'Low-bitrate cellular codec · Tests false-positive uncertainty',
    durationSec: 5.8,
    script:
      "Hi, it's me, I'm stuck at the terminal gate because my card declined at the counter. Can you read me the six digit verification code that just went to your phone?",
    ttsStyle: 'Compressed muffled phone speaker tone with background static',
    voiceName: 'Kore',
    defaultFlags: {
      urgentMoneyRequest: false,
      asksForOtpOrCredentials: true,
      createsPanicOrSecrecy: true,
      unverifiedCallerIdentity: true,
    },
    profile: 'ambiguous-compressed',
  },
  {
    id: 'sample-organic',
    title: 'Natural Family Check-In',
    subtitle: 'Organic breathing & pitch variation · Low-risk baseline',
    durationSec: 5.2,
    script:
      'Hey there, just wanted to let you know I dropped off the groceries on the porch. Call me back on my regular number whenever you get a free minute tonight.',
    ttsStyle: 'Warm, relaxed conversational tone with natural breath pauses',
    voiceName: 'Charon',
    defaultFlags: {
      urgentMoneyRequest: false,
      asksForOtpOrCredentials: false,
      createsPanicOrSecrecy: false,
      unverifiedCallerIdentity: false,
    },
    profile: 'natural-organic',
  },
];

export async function extractAudioFeatures(file: Blob): Promise<DecodedAudioSummary> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();

  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    const durationSec = audioBuffer.duration;

    // 1. Downsample waveform peaks (96 bars)
    const barCount = 96;
    const blockSize = Math.max(1, Math.floor(channelData.length / barCount));
    const waveformPeaks: number[] = [];
    let maxPeak = 0.001;

    for (let i = 0; i < barCount; i++) {
      const start = i * blockSize;
      const end = Math.min(channelData.length, start + blockSize);
      let peak = 0;
      for (let j = start; j < end; j++) {
        const abs = Math.abs(channelData[j]);
        if (abs > peak) peak = abs;
      }
      if (peak > maxPeak) maxPeak = peak;
      waveformPeaks.push(peak);
    }

    const normalizedPeaks = waveformPeaks.map((p) => Number(Math.min(1, p / maxPeak).toFixed(3)));

    // 2. Frame-by-frame acoustic analysis (25ms frames)
    const frameSize = Math.max(256, Math.floor(sampleRate * 0.025));
    const frameCount = Math.max(1, Math.floor(channelData.length / frameSize));

    const rmsValues: number[] = [];
    const zcrValues: number[] = [];
    const silenceFlags: boolean[] = [];

    for (let f = 0; f < frameCount; f++) {
      const offset = f * frameSize;
      let sumSq = 0;
      let zeroCrossings = 0;
      for (let i = 0; i < frameSize && offset + i < channelData.length; i++) {
        const s = channelData[offset + i];
        sumSq += s * s;
        if (i > 0) {
          const prev = channelData[offset + i - 1];
          if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) {
            zeroCrossings++;
          }
        }
      }
      const rms = Math.sqrt(sumSq / frameSize);
      const zcr = zeroCrossings / frameSize;
      rmsValues.push(rms);
      zcrValues.push(zcr);
      silenceFlags.push(rms < 0.014);
    }

    const rmsMean = rmsValues.reduce((a, b) => a + b, 0) / rmsValues.length;
    const rmsVariance =
      rmsValues.reduce((acc, v) => acc + Math.pow(v - rmsMean, 2), 0) / rmsValues.length;

    const nonZeroRms = rmsValues.filter((v) => v > 0.0005);
    const sortedRms = [...nonZeroRms].sort((a, b) => a - b);
    const p10 = sortedRms[Math.floor(sortedRms.length * 0.1)] || 0.001;
    const p95 = sortedRms[Math.floor(sortedRms.length * 0.95)] || 0.05;
    const dynamicRangeDb = Math.max(2, Math.min(60, 20 * Math.log10(p95 / Math.max(p10, 0.0005))));

    const zcrMean = zcrValues.reduce((a, b) => a + b, 0) / zcrValues.length;
    const zcrVariance =
      zcrValues.reduce((acc, v) => acc + Math.pow(v - zcrMean, 2), 0) / zcrValues.length;

    const silentFrames = silenceFlags.filter(Boolean).length;
    const silenceRatio = silentFrames / silenceFlags.length;

    // Measure pause length regularity across silence runs
    const pauseLengths: number[] = [];
    let currentRun = 0;
    for (const isSilent of silenceFlags) {
      if (isSilent) {
        currentRun++;
      } else if (currentRun >= 2) {
        pauseLengths.push(currentRun);
        currentRun = 0;
      } else {
        currentRun = 0;
      }
    }
    let pauseRegularity = 0.35;
    if (pauseLengths.length >= 2) {
      const meanPause = pauseLengths.reduce((a, b) => a + b, 0) / pauseLengths.length;
      const pauseStd = Math.sqrt(
        pauseLengths.reduce((acc, l) => acc + Math.pow(l - meanPause, 2), 0) / pauseLengths.length
      );
      const cv = meanPause > 0 ? pauseStd / meanPause : 1;
      pauseRegularity = Math.max(0.1, Math.min(0.95, 1 - cv * 0.65));
    }

    // Approximate spectral flatness & high-frequency rolloff using derivative energy ratio
    let totalDiffSq = 0;
    let totalSampleSq = 0;
    const step = Math.max(1, Math.floor(channelData.length / 24000));
    for (let i = step; i < channelData.length; i += step) {
      const cur = channelData[i];
      const prev = channelData[i - step];
      const diff = cur - prev;
      totalDiffSq += diff * diff;
      totalSampleSq += cur * cur;
    }
    const highFreqRolloffRatio =
      totalSampleSq > 0 ? Math.min(1, totalDiffSq / (totalSampleSq * 2.2)) : 0.15;

    const spectralFlatness = Math.max(
      0.08,
      Math.min(0.85, 0.52 - Math.min(0.35, dynamicRangeDb / 100) + Math.min(0.25, zcrMean * 1.4))
    );

    return {
      waveformPeaks: normalizedPeaks,
      metrics: {
        durationSec: Number(durationSec.toFixed(2)),
        sampleRate,
        rmsMean: Number(rmsMean.toFixed(4)),
        rmsVariance: Number(rmsVariance.toFixed(5)),
        dynamicRangeDb: Number(dynamicRangeDb.toFixed(1)),
        zcrMean: Number(zcrMean.toFixed(4)),
        zcrVariance: Number(zcrVariance.toFixed(5)),
        silenceRatio: Number(silenceRatio.toFixed(3)),
        pauseRegularity: Number(pauseRegularity.toFixed(2)),
        spectralFlatness: Number(spectralFlatness.toFixed(2)),
        highFreqRolloffRatio: Number(highFreqRolloffRatio.toFixed(2)),
      },
    };
  } finally {
    await ctx.close();
  }
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Failed to encode audio file.'));
        return;
      }
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Unable to read audio file.'));
    reader.readAsDataURL(blob);
  });
}

export function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/**
 * Generates an instant offline WAV sample representing distinct acoustic profiles
 * (synthetic rhythmic cadence, noisy compressed codec, or organic modulated cadence)
 * so sample demonstrations always play reliably even without external TTS API access.
 */
export function synthesizeSampleWavBlob(scenario: SampleScenario): Blob {
  const sampleRate = 16000;
  const totalSamples = Math.floor(sampleRate * scenario.durationSec);
  const buffer = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    let env = 0;
    let freq = 145;

    if (scenario.profile === 'synthetic-scam') {
      // Uniform robotic syllable cadence (4 Hz) with abrupt clockwork pauses every 1.5s
      const phraseCycle = t % 1.5;
      const inPause = phraseCycle > 1.18;
      env = inPause ? 0.002 : 0.32 * Math.abs(Math.sin(Math.PI * (t * 4.0)));
      freq = 152 + 6 * Math.sin(t * 2.5); // Unusually flat pitch contour
      const harmonic =
        0.55 * Math.sin(2 * Math.PI * freq * t) +
        0.25 * Math.sin(2 * Math.PI * freq * 2 * t) +
        0.12 * Math.sin(2 * Math.PI * freq * 3 * t);
      buffer[i] = env * harmonic;
    } else if (scenario.profile === 'ambiguous-compressed') {
      // Irregular speech bursts mixed with band-limited phone static
      const syllable = Math.sin(t * 11.3) * Math.cos(t * 3.7);
      const gate = Math.sin(t * 1.9) > -0.35 ? 1 : 0.05;
      env = gate * (0.14 + 0.16 * Math.abs(syllable));
      freq = 185 + 24 * Math.sin(t * 4.2);
      const noise = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const tone = 0.5 * Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(2 * Math.PI * freq * 2.1 * t);
      buffer[i] = Math.max(-0.9, Math.min(0.9, env * tone + noise * 0.035));
    } else {
      // Natural organic cadence with wider pitch expression and soft room breath
      const phrase = Math.sin(t * 1.45 + 0.4) > -0.25 ? 1 : 0.02;
      const mod = 0.5 + 0.5 * Math.sin(t * 6.8 + Math.sin(t * 2.1));
      env = phrase * (0.08 + 0.34 * mod);
      freq = 128 + 38 * Math.sin(t * 2.3) + 14 * Math.cos(t * 5.1);
      const breath = ((Math.sin(i * 78.233) * 19341.123) % 1) * 0.012;
      const voice =
        0.52 * Math.sin(2 * Math.PI * freq * t) +
        0.28 * Math.sin(2 * Math.PI * freq * 2 * t) +
        0.14 * Math.sin(2 * Math.PI * freq * 3 * t) +
        0.06 * Math.sin(2 * Math.PI * freq * 4 * t);
      buffer[i] = Math.max(-0.9, Math.min(0.9, env * voice + breath));
    }
  }

  return encodeWavFromFloat32(buffer, sampleRate);
}

function encodeWavFromFloat32(samples: Float32Array, sampleRate: number): Blob {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = samples.length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}
